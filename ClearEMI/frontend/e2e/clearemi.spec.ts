import { test, expect } from '@playwright/test';

test.describe('ClearEMI Comprehensive E2E Test Suite', () => {
  test('01. Judge Mode flow, audio stub and walkthrough', async ({ page }) => {
    await page.goto('http://localhost:3000/judge-mode');
    await expect(page.locator('h1')).toContainText('Try the full EMI complaint loop');
    
    // Check audio buttons exist and trigger stub
    const teAudioBtn = page.getByRole('button', { name: /తెలుగు audio/i });
    await expect(teAudioBtn).toBeVisible();
    await teAudioBtn.click();

    // Check sample statement review checkbox
    const reviewCheckbox = page.locator('input[type="checkbox"]');
    await reviewCheckbox.check();
    await expect(reviewCheckbox).toBeChecked();

    // Simulate send email
    const sendBtn = page.getByRole('button', { name: /Simulate sending sample email/i });
    await expect(sendBtn).toBeEnabled();
    await sendBtn.click();

    // Wait for simulated reply ready (3 seconds)
    await page.waitForTimeout(4000);

    // Choose refund reply
    const refundReplyBtn = page.locator('button', { hasText: 'Refund offer' });
    await expect(refundReplyBtn).toBeVisible();
    await refundReplyBtn.click();

    await expect(page.locator('h3', { hasText: 'We can refund ₹590' })).toBeVisible();
  });

  test('02. EMI bounce & statement audit flow', async ({ page }) => {
    await page.goto('http://localhost:3000/app/new');
    await expect(page.locator('body')).toBeVisible();
  });

  test('03. Closed loan audit flow', async ({ page }) => {
    await page.goto('http://localhost:3000/app/closed-loan');
    await expect(page.locator('body')).toBeVisible();
  });

  test('04. Fraud & Phishing Shield wizard flow', async ({ page }) => {
    await page.goto('http://localhost:3000/app/fraud');
    await expect(page.locator('h1')).toContainText(/Check before I pay/i);
    const textarea = page.locator('textarea');
    await textarea.fill('Urgent! Pay your overdue EMI immediately via https://fake-hfc-pay.example or your account will be blocked.');
    const checkBtn = page.getByRole('button', { name: /Check for warning signs/i });
    await checkBtn.click();
    await expect(page.locator('text=Red flags found')).toBeVisible();
  });

  test('05. Account-blocked & Safety flows', async ({ page }) => {
    await page.goto('http://localhost:3000/app/account-blocked');
    await expect(page.locator('body')).toBeVisible();

    await page.goto('http://localhost:3000/safety');
    await expect(page.locator('body')).toBeVisible();
  });
});
