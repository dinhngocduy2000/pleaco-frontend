import { expect, type Page, test } from '@playwright/test'
import profileData from '../../data/profile.json' with { type: 'json' }
import { setupAuthenticatedPage } from '../../utils/setup-authenticated'

async function setup(page: Page, role = 'owner', empty = false) {
  const profile = structuredClone(profileData.activeOwnerUser)
  profile.data.group.role = role
  await setupAuthenticatedPage(page, profile)
  const detail = {
    data: {
      id: 'map-1',
      name: 'Cleaning warehouse',
      dimension_x: 20,
      dimension_y: 12,
      status: 'ASSIGNED',
      created_at: '2026-09-01',
      updated_at: '2026-09-01',
      description: null,
      tags: [],
      zones: [],
      boundary: null,
      docking_stations: [],
      robots: empty
        ? []
        : ['Atlas', 'Nova'].map((name, i) => ({
            id: `robot-${i + 1}`,
            name,
            serial_num: `SN-${i + 1}`,
            model: 'PRO',
            connection_status: 'ONLINE',
            operational_status: 'IDLE',
          })),
    },
    message: 'OK',
    statusCode: 200,
  }
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.method() === 'GET') requests.push(new URL(request.url()).pathname)
  })
  await page.route('**/api/v1/maps/map-1', (route) => route.fulfill({ json: detail }))
  await page.route('**/api/v1/maps/map-1/robot-positions', (route) =>
    route.fulfill({ json: { data: { robots: [] }, message: 'OK', statusCode: 200 } }),
  )
  await page.goto('/operations/maps/map-1')
  await expect(page.getByRole('button', { name: 'Actions', exact: true })).toBeVisible()
  return { requests, detail }
}
async function openDialog(page: Page) {
  await page.getByRole('button', { name: 'Actions', exact: true }).click()
  await page.getByRole('menuitem', { name: 'Start a cleaning task' }).click()
  return page.getByRole('dialog', { name: 'Start a cleaning task', exact: true })
}
for (const role of ['owner', 'admin', 'moderator', 'member', 'guest', '']) {
  test(`menu permissions for ${role || 'unknown role'}`, async ({ page }) => {
    await setup(page, role)
    await page.getByRole('button', { name: 'Actions', exact: true }).click()
    const adjust = page.getByRole('menuitem', { name: 'Adjust layout' })
    const clean = page.getByRole('menuitem', { name: 'Start a cleaning task' })
    if (['owner', 'admin'].includes(role)) await expect(adjust).toBeEnabled()
    else await expect(adjust).toBeDisabled()
    if (['owner', 'admin', 'moderator', 'member'].includes(role)) await expect(clean).toBeEnabled()
    else await expect(clean).toBeDisabled()
  })
}
test('selects one robot, retains it after error, retries without fetching map or task progress', async ({
  page,
}) => {
  const { requests } = await setup(page)
  const posts: unknown[] = []
  await page.route('**/maps/map-1/cleaning-tasks', async (route) => {
    expect(route.request().method()).toBe('POST')
    posts.push(route.request().postDataJSON())
    await route.fulfill({
      status: posts.length === 1 ? 409 : 202,
      json:
        posts.length === 1
          ? { detail: 'Robot is busy' }
          : { data: { task_id: 'task-1', status: 'QUEUED' }, message: 'Queued', statusCode: 202 },
    })
  })
  const before = requests.filter((path) => path === '/api/v1/maps/map-1').length
  const dialog = await openDialog(page)
  await expect(dialog.getByRole('button', { name: 'Start', exact: true })).toBeDisabled()
  await expect(dialog.getByRole('button', { name: 'Manage Robot Assignment' })).toHaveCount(0)
  const atlas = dialog.getByRole('button', { name: /Atlas/ })
  const nova = dialog.getByRole('button', { name: /Nova/ })
  await atlas.click()
  await nova.focus()
  await page.keyboard.press('Enter')
  await expect(atlas).toHaveAttribute('aria-pressed', 'false')
  await expect(nova).toHaveAttribute('aria-pressed', 'true')
  await dialog.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page.getByText('Robot is busy', { exact: true })).toBeVisible()
  await expect(nova).toHaveAttribute('aria-pressed', 'true')
  await dialog.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(
    page.getByText('Cleaning task initiated successfully.', { exact: true }),
  ).toBeVisible()
  await expect(dialog).not.toBeVisible()
  expect(posts).toEqual([{ robot_id: 'robot-2' }, { robot_id: 'robot-2' }])
  expect(requests.filter((path) => path === '/api/v1/maps/map-1')).toHaveLength(before)
  expect(requests.some((path) => path.includes('/cleaning-tasks/'))).toBe(false)
})
test('cancel resets selection; empty maps cannot start', async ({ page }) => {
  await setup(page)
  const posts: unknown[] = []
  await page.route('**/maps/map-1/cleaning-tasks', (route) => {
    posts.push(route.request().postDataJSON())
    return route.abort()
  })
  let dialog = await openDialog(page)
  await dialog.getByRole('button', { name: /Atlas/ }).click()
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  dialog = await openDialog(page)
  await expect(dialog.getByRole('button', { name: 'Start', exact: true })).toBeDisabled()
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  await page.route('**/api/v1/maps/map-1', (route) =>
    route.fulfill({
      json: {
        data: {
          id: 'map-1',
          name: 'Empty map',
          dimension_x: 20,
          dimension_y: 12,
          status: 'UNASSIGNED',
          tags: [],
          zones: [],
          robots: [],
          docking_stations: [],
          boundary: null,
          created_at: '2026-09-01',
          updated_at: '2026-09-01',
        },
        message: 'OK',
        statusCode: 200,
      },
    }),
  )
  await page.reload()
  dialog = await openDialog(page)
  await expect(dialog.getByText('No robots are assigned to this map.')).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Start', exact: true })).toBeDisabled()
  expect(posts).toEqual([])
})
test('pending request blocks dismissal and repeated submission', async ({ page }) => {
  await setup(page)
  let release!: () => void
  const gate = new Promise<void>((resolve) => {
    release = resolve
  })
  let count = 0
  await page.route('**/maps/map-1/cleaning-tasks', async (route) => {
    count++
    await gate
    await route.fulfill({
      status: 202,
      json: { data: { task_id: 'task-1' }, message: 'Queued', statusCode: 202 },
    })
  })
  const dialog = await openDialog(page)
  await dialog.getByRole('button', { name: /Atlas/ }).click()
  await dialog.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(dialog.getByRole('button', { name: 'Starting…', exact: true })).toBeDisabled()
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeDisabled()
  await expect(dialog.getByRole('button', { name: /Atlas/ })).toBeDisabled()
  await dialog.getByRole('button', { name: 'Close', exact: true }).click()
  await page.keyboard.press('Escape')
  await page.mouse.click(1, 1)
  await expect(dialog).toBeVisible()
  expect(count).toBe(1)
  release()
  await expect(dialog).not.toBeVisible()
})
