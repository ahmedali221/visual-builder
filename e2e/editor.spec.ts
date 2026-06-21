import { expect, test, type Page } from '@playwright/test';

async function openEditor(page: Page) {
  await page.goto('/editor');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('[data-testid="canvas"]', { timeout: 10_000 });
}

async function dragPaletteWidget(page: Page, type: string) {
  const palette = page.locator(`[data-testid="palette-${type}"]`);
  const canvas = page.locator('[data-testid="canvas"]');
  const paletteBbox = await palette.boundingBox();
  const canvasBbox = await canvas.boundingBox();

  expect(paletteBbox).not.toBeNull();
  expect(canvasBbox).not.toBeNull();

  await page.mouse.move(paletteBbox!.x + paletteBbox!.width / 2, paletteBbox!.y + paletteBbox!.height / 2);
  await page.mouse.down();
  await page.mouse.move(paletteBbox!.x + paletteBbox!.width / 2 + 10, paletteBbox!.y + paletteBbox!.height / 2);
  await page.mouse.move(canvasBbox!.x + canvasBbox!.width / 2, canvasBbox!.y + canvasBbox!.height / 2, { steps: 10 });
  await page.mouse.up();
}

test.describe('Widget drag and drop', () => {
  test('drag Text widget from palette onto canvas', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Widgets' }).click();
    await dragPaletteWidget(page, 'Text');
    await expect(page.locator('[data-testid="canvas"]').getByText('Hello World')).toBeVisible();
  });
});

test.describe('Persistence', () => {
  test('widgets survive a page reload', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Widgets' }).click();
    await dragPaletteWidget(page, 'Text');
    await expect(page.locator('[data-testid="canvas"]').getByText('Hello World')).toBeVisible();
    await page.reload();
    await expect(page.locator('[data-testid="canvas"]').getByText('Hello World')).toBeVisible();
  });
});

test.describe('Search filtering', () => {
  test('typing "but" on Widgets tab shows only Button', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Widgets' }).click();
    const leftPanel = page.locator('[data-testid="left-panel"]');
    await page.locator('[data-testid="panel-search"]').fill('but');
    await expect(leftPanel.getByText('Button')).toBeVisible();
    await expect(leftPanel.getByText('Text', { exact: true })).not.toBeVisible();
  });
});

test.describe('Undo / Redo', () => {
  test('Ctrl+Z reverts a widget addition', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Widgets' }).click();
    await dragPaletteWidget(page, 'Text');
    await expect(page.locator('[data-testid="canvas"]').getByText('Hello World')).toBeVisible();
    await page.keyboard.press('Control+z');
    await expect(page.locator('[data-testid="canvas"]').getByText('Hello World')).not.toBeVisible();
  });

  test('Undo button is disabled on fresh load', async ({ page }) => {
    await openEditor(page);
    await expect(page.locator('[data-testid="undo-btn"]')).toBeDisabled();
  });

  test('Redo button enables after undo', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Widgets' }).click();
    await dragPaletteWidget(page, 'Text');
    await page.locator('[data-testid="undo-btn"]').click();
    await expect(page.locator('[data-testid="redo-btn"]')).not.toBeDisabled();
  });

  test('slider drag produces a single undo step', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Widgets' }).click();
    await dragPaletteWidget(page, 'Text');
    const text = page.locator('[data-testid="canvas"]').getByText('Hello World');
    await text.click();
    const range = page.locator('[data-testid="right-panel"] input[type="range"]').first();
    const box = await range.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width * 0.2, box!.y + box!.height / 2);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width * 0.8, box!.y + box!.height / 2, { steps: 8 });
    await page.mouse.up();
    await expect(text).not.toHaveCSS('font-size', '14px');
    await page.locator('[data-testid="undo-btn"]').click();
    await expect(text).toHaveCSS('font-size', '14px');
  });
});

test.describe('Preview mode', () => {
  test('clicking Preview hides panels and shows Exit Preview', async ({ page }) => {
    await openEditor(page);
    await page.locator('[data-testid="preview-btn"]').click();
    await expect(page.locator('[data-testid="preview-btn"]')).toContainText('Exit Preview');
    await expect(page.locator('[data-testid="left-panel"]')).not.toBeVisible();
    await expect(page.locator('[data-testid="right-panel"]')).not.toBeVisible();
  });

  test('Switch toggles in preview without affecting edit-mode state', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Widgets' }).click();
    await dragPaletteWidget(page, 'Switch');
    await page.locator('[data-testid="preview-btn"]').click();
    const previewSwitch = page.locator('[data-testid="canvas"]').getByText('Toggle').locator('..');
    await expect(previewSwitch.locator('.bg-slate-300')).toHaveCount(1);
    await previewSwitch.click();
    await expect(previewSwitch.locator('.bg-blue-600')).toHaveCount(1);
    await page.locator('[data-testid="preview-btn"]').click();
    const editSwitch = page.locator('[data-testid="canvas"]').getByText('Toggle').locator('..');
    await expect(editSwitch.locator('.bg-slate-300')).toHaveCount(1);
  });

  test('Escape exits preview', async ({ page }) => {
    await openEditor(page);
    await page.locator('[data-testid="preview-btn"]').click();
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-testid="preview-btn"]')).toContainText('Preview');
  });

  test('edit-mode data unchanged after preview interactions', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Widgets' }).click();
    await dragPaletteWidget(page, 'Switch');
    await page.locator('[data-testid="preview-btn"]').click();
    await page.locator('[data-testid="canvas"]').getByText('Toggle').click();
    await page.keyboard.press('Escape');
    await page.reload();
    const editSwitch = page.locator('[data-testid="canvas"]').getByText('Toggle').locator('..');
    await expect(editSwitch.locator('.bg-slate-300')).toHaveCount(1);
  });
});

test.describe('Modules and tabs', () => {
  test('Add Module creates a new blank page tab', async ({ page }) => {
    await openEditor(page);
    await page.locator('[data-testid="add-tab-btn"]').click();
    await page.getByRole('button', { name: 'Add Module' }).click();
    await expect(page.getByRole('button', { name: /Untitled/ })).toBeVisible();
  });

  test('Module name is editable from right panel', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('button', { name: 'Auth', exact: true }).click();
    const input = page.locator('[data-testid="right-panel"] input').first();
    await input.fill('Accounts');
    await expect(page.getByRole('button', { name: 'Accounts', exact: true })).toBeVisible();
  });
});
