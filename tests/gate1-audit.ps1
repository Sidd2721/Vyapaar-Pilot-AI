#!/usr/bin/env pwsh
# VANIK Gate 1 Audit Script — Phase B
# Run from the MAIN workspace: cd c:\Users\avadu\OneDrive\Desktop\Vanik
# Outputs GATE 1 PASSED or GATE 1 FAILED with details.

$PASS = $true
$FAILURES = @()

Write-Host "=== GATE 1 AUDIT ===" -ForegroundColor Cyan
Write-Host ""

# 1. Typecheck
Write-Host "1. npm run typecheck" -ForegroundColor Yellow
$tc = npm run typecheck 2>&1
if ($LASTEXITCODE -ne 0) {
    $PASS = $false
    $FAILURES += "TYPECHECK FAILED:`n$($tc | Select-Object -Last 20 | Out-String)"
    Write-Host "  FAILED (exit $LASTEXITCODE)" -ForegroundColor Red
} else {
    Write-Host "  PASSED (exit 0)" -ForegroundColor Green
}

# 2. Vitest unit/contract tests
Write-Host "2. npx vitest run --reporter=dot" -ForegroundColor Yellow
$vt = npx vitest run --reporter=dot 2>&1
if ($LASTEXITCODE -ne 0) {
    $PASS = $false
    $FAILURES += "VITEST FAILED:`n$($vt | Select-Object -Last 30 | Out-String)"
    Write-Host "  FAILED (exit $LASTEXITCODE)" -ForegroundColor Red
    $vt | Select-Object -Last 20 | Write-Host
} else {
    # Extract pass count
    $summary = ($vt | Select-String "Tests" | Select-Object -Last 1).Line
    Write-Host "  PASSED (exit 0) — $summary" -ForegroundColor Green
}

# 3. Build
Write-Host "3. npm run build" -ForegroundColor Yellow
$build = npm run build --silent 2>&1
if ($LASTEXITCODE -ne 0) {
    $PASS = $false
    $FAILURES += "BUILD FAILED:`n$($build | Select-Object -Last 10 | Out-String)"
    Write-Host "  FAILED (exit $LASTEXITCODE)" -ForegroundColor Red
    $build | Select-Object -Last 5 | Write-Host
} else {
    Write-Host "  PASSED (exit 0)" -ForegroundColor Green
    $build | Select-Object -Last 3 | Write-Host
}

# 4. Playwright e2e
Write-Host "4. npx playwright test --reporter=line" -ForegroundColor Yellow
# Ensure no stale node processes are holding port 3000
Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | ForEach-Object {
    Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue
}
$pw = npx playwright test --workers=1 --reporter=line 2>&1
if ($LASTEXITCODE -ne 0) {
    $PASS = $false
    $FAILURES += "PLAYWRIGHT FAILED:`n$($pw | Select-Object -Last 20 | Out-String)"
    Write-Host "  FAILED (exit $LASTEXITCODE)" -ForegroundColor Red
    $pw | Select-Object -Last 10 | Write-Host
} else {
    $pwSummary = ($pw | Select-String "passed" | Select-Object -Last 1).Line
    Write-Host "  PASSED (exit 0) — $pwSummary" -ForegroundColor Green
}

Write-Host ""
if ($PASS) {
    Write-Host "GATE 1 PASSED" -ForegroundColor Green
    Write-Host "  typecheck: exit 0"
    Write-Host "  vitest: exit 0"
    Write-Host "  build: exit 0"
    Write-Host "  playwright: exit 0"
} else {
    Write-Host "GATE 1 FAILED" -ForegroundColor Red
    foreach ($f in $FAILURES) {
        Write-Host "---" -ForegroundColor Red
        Write-Host $f -ForegroundColor Red
    }
}
