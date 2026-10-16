#Requires -Version 5.1
<#
.SYNOPSIS
  Bumps src/manifest.json version and builds a Chrome Web Store ZIP under release/.

.PARAMETER Bump
  patch (default) | minor | major | or an exact semver like 1.2.3

.EXAMPLE
  .\scripts\prepare-release.ps1
  .\scripts\prepare-release.ps1 -Bump minor
  .\scripts\prepare-release.ps1 -Bump 1.0.0
#>
param(
  [Parameter()]
  [string]$Bump = 'patch'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$srcDir = Join-Path $root 'src'
$manifestPath = Join-Path $srcDir 'manifest.json'
if (-not (Test-Path $manifestPath)) {
  throw "manifest.json not found at $manifestPath"
}

$manifestRaw = Get-Content -Raw -Path $manifestPath -Encoding UTF8
if ($manifestRaw -notmatch '"version"\s*:\s*"([^"]+)"') {
  throw 'Could not find "version" in manifest.json'
}
$current = $Matches[1]

function Get-NextVersion([string]$currentVersion, [string]$bumpKind) {
  if ($bumpKind -match '^\d+\.\d+\.\d+$') {
    return $bumpKind
  }

  $parts = $currentVersion.Split('.')
  while ($parts.Count -lt 3) { $parts += '0' }
  $major = [int]$parts[0]
  $minor = [int]$parts[1]
  $patch = [int]$parts[2]

  switch ($bumpKind.ToLowerInvariant()) {
    'major' { return "$($major + 1).0.0" }
    'minor' { return "$major.$($minor + 1).0" }
    'patch' { return "$major.$minor.$($patch + 1)" }
    default { throw "Unknown bump '$bumpKind'. Use patch, minor, major, or x.y.z" }
  }
}

$next = Get-NextVersion $current $Bump
$manifestRaw = $manifestRaw -replace '("version"\s*:\s*")[^"]+(")', "`${1}$next`${2}"
[System.IO.File]::WriteAllText($manifestPath, $manifestRaw, (New-Object System.Text.UTF8Encoding $false))

$releaseDir = Join-Path $root 'release'
New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null

$zipName = "tickmyride-extension-$next.zip"
$out = Join-Path $releaseDir $zipName
if (Test-Path $out) { Remove-Item $out -Force }

$stage = Join-Path $env:TEMP ("tickmyride-extension-pack-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage | Out-Null

try {
  # Package only extension sources — ZIP root = contents of src/
  Copy-Item (Join-Path $srcDir '*') -Destination $stage -Recurse -Force

  if (-not (Test-Path (Join-Path $stage 'manifest.json'))) {
    throw 'Staging failed: manifest.json missing'
  }

  Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $out -CompressionLevel Optimal
}
finally {
  if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::OpenRead($out)
try {
  $names = @($zip.Entries | ForEach-Object { $_.FullName -replace '\\', '/' })
  if ($names -notcontains 'manifest.json') {
    throw 'ZIP is invalid: manifest.json is not at the archive root'
  }
}
finally {
  $zip.Dispose()
}

Write-Output "VERSION_PREV=$current"
Write-Output "VERSION_NEXT=$next"
Write-Output "ZIP=$out"
Write-Output "SIZE=$((Get-Item $out).Length)"
