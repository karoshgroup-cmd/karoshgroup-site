@echo off
rem Karosh System: lets the "Open Folder" button open a shoot folder in Windows File Explorer.
rem Run once on each computer. No administrator rights needed. Run with "remove" to undo.
rem It only adds a "karosh-folder:" link for this Windows user, and that link can only open existing folders.
setlocal
set "KS_SRC=%~f0"
set "KS_ARG=%~1"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "$t=[IO.File]::ReadAllText($env:KS_SRC,[Text.Encoding]::UTF8); $m='#==='+'SETUP==='; Invoke-Expression $t.Substring($t.IndexOf($m))"
echo.
pause
exit /b

#===SETUP===
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'KaroshSystem'
$file = Join-Path $dir 'open-folder.ps1'
$key = 'HKCU:\Software\Classes\karosh-folder'
if ($env:KS_ARG -eq 'remove') {
  if (Test-Path $key) { Remove-Item $key -Recurse }
  if (Test-Path -LiteralPath $file) { Remove-Item -LiteralPath $file }
  Write-Host 'Karosh System: removed.'
  return
}
$code = @'
param([string]$u)
$p = ''
if ($u -match '^karosh-folder:/*open/?\?p=([^&#]+)$') { $p = [Uri]::UnescapeDataString($Matches[1]).Replace('/', '\') }
if ($p -notmatch '^[A-Za-z]:\\[^"<>|?*:\x00-\x1f]*$' -or $p -match '(^|\\)\.\.(\\|$)') { exit 1 }
if (Test-Path -LiteralPath $p -PathType Container) { Invoke-Item -LiteralPath $p; exit 0 }
Add-Type -AssemblyName System.Windows.Forms
[void][Windows.Forms.MessageBox]::Show("This folder was not found on this computer:`n$p`n`nئەم فۆڵدەرە لەسەر ئەم کۆمپیتەرە نەدۆزرایەوە.", 'Karosh System')
exit 2
'@
[void][IO.Directory]::CreateDirectory($dir)
[IO.File]::WriteAllText($file, $code, (New-Object Text.UTF8Encoding($true)))
$ps = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
[void](New-Item "$key\shell\open\command" -Force)
Set-Item $key 'URL:Karosh System folder'
Set-ItemProperty $key 'URL Protocol' ''
Set-Item "$key\shell\open\command" ('"{0}" -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File "{1}" "%1"' -f $ps, $file)
Write-Host ''
Write-Host '  Karosh System: done. Go back to the program and press Open Folder.' -ForegroundColor Green
