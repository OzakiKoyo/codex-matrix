param([switch]$Intro)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName PresentationFramework
$mutex=[Threading.Mutex]::new($false,'Local\CodexMatrixAppearance')
$owned=$false
try {
    & "$PSScriptRoot\python\python.exe" "$PSScriptRoot\restore-theme.py"
    if ($LASTEXITCODE) { throw 'Theme update failed. Check config.toml.' }
    try { $owned=$mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $owned=$true }
    if (!$owned) { return }
    $pkg=Get-AppxPackage OpenAI.Codex | Sort-Object Version -Descending | Select-Object -First 1
    $exe=Join-Path $pkg.InstallLocation 'app\ChatGPT.exe'
    if (Get-Process ChatGPT -ErrorAction SilentlyContinue | Where-Object {$_.Path -eq $exe}) {
        [void][Windows.MessageBox]::Show('Quit Codex including its tray icon, then use Codex Matrix again.','Codex Matrix')
        return
    }
    $env:MATRIX_INTRO=if ($Intro -or (Test-Path "$PSScriptRoot\intro.on")) {'1'} else {'0'}
    & "$PSScriptRoot\node-v24.24.0-win-x64\node.exe" "$PSScriptRoot\launch.mjs" $exe
    if ($LASTEXITCODE) { throw 'Rain unavailable. Use the official shortcut or check your Codex version.' }
} catch { [void][Windows.MessageBox]::Show($_.Exception.Message,'Codex Matrix') }
finally { if ($owned) { $mutex.ReleaseMutex() }; $mutex.Dispose() }
