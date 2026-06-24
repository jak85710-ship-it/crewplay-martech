# Push crewplay-martech to GitHub (jak85710-ship-it)
# Run in PowerShell from repo root after: gh auth login

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot\..

$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")

Write-Host "Checking GitHub login..."
gh auth status
if ($LASTEXITCODE -ne 0) {
  Write-Host ""
  Write-Host "Please run first: gh auth login"
  Write-Host "  Choose: GitHub.com -> HTTPS -> Login with browser"
  exit 1
}

$repo = "jak85710-ship-it/crewplay-martech"
Write-Host "Creating repo $repo (if not exists)..."
gh repo view $repo 2>$null
if ($LASTEXITCODE -ne 0) {
  gh repo create $repo --public --source=. --remote=origin --description "CrewPlay internal MarTech Ops — CRM, AAR, Demo, QR"
} else {
  git remote remove origin 2>$null
  git remote add origin "https://github.com/$repo.git"
}

Write-Host "Pushing to GitHub..."
git push -u origin main

Write-Host ""
Write-Host "Done! Repo URL: https://github.com/$repo"
Write-Host "Netlify: Add new site -> Import -> select crewplay-martech"
