$ErrorActionPreference = 'Stop'
$hashes = @{}
foreach ($line in Get-Content -LiteralPath (Join-Path $PSScriptRoot SHA256SUMS)) {
    if ($line -notmatch '^([0-9a-f]{64})  (.+)$') { throw 'Invalid checksum record' }
    $hash = $Matches[1]
    $file = $Matches[2]
    $hashes[$file] = $hash
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $PSScriptRoot $file)).Hash -ne $hash) { throw "Checksum mismatch for $file" }
}
$families = (Get-Content -Raw -LiteralPath (Join-Path $PSScriptRoot manifest.json) | ConvertFrom-Json).families
$files = @($families | ForEach-Object { $_.files })
if (!$files.Count -or $files.Count -ne @($hashes.Keys | Where-Object { $_ -match '\.(ttf|woff2)$' }).Count) { throw 'Incomplete manifest' }
foreach ($file in $files) {
    if (!$hashes.ContainsKey($file.path) -or $hashes[$file.path] -ne $file.sha256) { throw "Manifest mismatch for $($file.path)" }
}
$dest = Join-Path $env:LOCALAPPDATA 'Microsoft\Windows\Fonts'
$key = 'HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts'
New-Item -ItemType Directory -Path $dest -Force | Out-Null
if (!(Test-Path $key)) { New-Item -Path $key | Out-Null }
foreach ($family in $families) {
    foreach ($file in $family.files | Where-Object format -eq ttf) {
        $src = Join-Path $PSScriptRoot $file.path
        $target = Join-Path $dest (Split-Path -Leaf $src)
        if (!(Test-Path -LiteralPath $target) -or (Get-FileHash -Algorithm SHA256 -LiteralPath $target).Hash -ne $file.sha256) {
            Copy-Item -LiteralPath $src -Destination $target -Force
        }
        $style = [IO.Path]::GetFileNameWithoutExtension($src).Split('-')[-1]
        New-ItemProperty -Path $key -Name "$($family.family) $style (TrueType)" -Value $target -PropertyType String -Force | Out-Null
    }
}
Write-Output 'Sign out and back in to load the fonts in all applications.'
