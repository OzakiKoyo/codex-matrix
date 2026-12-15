param([switch]$Restore,[switch]$TestInstall,[switch]$Intro,[switch]$NoLaunch)
$ErrorActionPreference='Stop'
$target=Join-Path $env:LOCALAPPDATA 'CodexMatrix'
$desktop=[Environment]::GetFolderPath('Desktop')
$pkg=Get-AppxPackage OpenAI.Codex | Sort-Object Version -Descending | Select-Object -First 1
if($TestInstall){
    $target=Join-Path $env:TEMP 'CodexMatrix-Installer-Test'
    $desktop=$target
    $env:CODEX_HOME=Join-Path $target 'test-home'
    New-Item -ItemType Directory -Force $env:CODEX_HOME | Out-Null
    if(!$Restore) { Set-Content "$env:CODEX_HOME\config.toml" -Encoding ascii -Value @('model = "example"','[desktop]','appearanceTheme = "light"','other = true') }
}
$link=Join-Path $desktop 'Codex Matrix Rain.lnk'
$python=Join-Path $target 'python\python.exe'
$ws=New-Object -ComObject WScript.Shell
if($Restore){
    & $python "$target\restore-theme.py" --restore
    if($LASTEXITCODE){ throw 'Restore failed. No shortcut removed.' }
    if((Test-Path $link) -and $ws.CreateShortcut($link).Arguments.Contains("$target\Start-CodexMatrix.ps1")){ Remove-Item -LiteralPath $link }
    Write-Host 'Original appearance restored. Restart via the official app.'
    exit 0
}
if(!$pkg -or !(Test-Path "$($pkg.InstallLocation)\app\ChatGPT.exe")){ throw 'Install the Windows Store build of Codex first.' }
if(!$env:CODEX_HOME){$env:CODEX_HOME=Join-Path $HOME '.codex'}
if(!(Test-Path "$env:CODEX_HOME\config.toml")){throw 'Start Codex once and check CODEX_HOME.'}
if((Test-Path $link) -and !$ws.CreateShortcut($link).Arguments.Contains("$target\Start-CodexMatrix.ps1")){throw 'Unrelated desktop shortcut exists. Rename it first.'}
New-Item -ItemType Directory -Force $target | Out-Null
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$ProgressPreference='SilentlyContinue'
function ReadDigest($file){
    $sha=[Security.Cryptography.SHA256]::Create()
    $stream=[IO.File]::OpenRead($file)
    try {return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','')}
    finally {$stream.Dispose();$sha.Dispose()}
}
function InstallRuntime($url,$hash,$folder,$binary){
    if(Test-Path "$folder\$binary"){return}
    $zip=Join-Path $target ([IO.Path]::GetFileName($url))
    Write-Host "Downloading $url"
    Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $zip
    if((ReadDigest $zip) -ne $hash){throw 'Runtime SHA-256 mismatch.'}
    Expand-Archive -LiteralPath $zip -DestinationPath $folder -Force
    Remove-Item -LiteralPath $zip
    if(!(Test-Path "$folder\$binary")){throw 'Missing runtime executable.'}
}
InstallRuntime 'https://www.python.org/ftp/python/3.13.12/python-3.13.12-embed-amd64.zip' '76F238F606250C87C6BEAC75DCCD35EE99070A13490555936ABB6CB64ECCE3D0' "$target\python" 'python.exe'
InstallRuntime 'https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip' '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc' $target 'node-v24.24.0-win-x64\node.exe'
foreach($file in 'launch.mjs','matrix-effect.js','restore-theme.py','Start-CodexMatrix.ps1'){
    Copy-Item -LiteralPath "$PSScriptRoot\$file" -Destination $target -Force
}
$font='fusion-pixel-12px-monospaced-zh_hant.ttf'
$source="$PSScriptRoot\font\$font"
if((ReadDigest $source) -ne '6D0F7495EDD00E20241BBF52586E7BEA09700EF058D856289EA79526363539FF'){throw 'Font checksum mismatch.'}
if(!$TestInstall){
    $dir="$env:LOCALAPPDATA\Microsoft\Windows\Fonts"
    New-Item -ItemType Directory -Force $dir | Out-Null
    if(!(Test-Path "$dir\$font")){
        Copy-Item $source $dir
    }elseif((ReadDigest "$dir\$font") -ne (ReadDigest $source)){throw 'Different font found under the same name.'}
    $key='HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts'
    if(!(Test-Path $key)){New-Item $key | Out-Null}
    New-ItemProperty $key -Name 'Fusion Pixel 12px Mono zh-Hant (TrueType)' -PropertyType String -Value "$dir\$font" -Force | Out-Null
    Add-Type -Name FontLoader -Namespace Matrix -MemberDefinition '[System.Runtime.InteropServices.DllImport("gdi32.dll", CharSet=System.Runtime.InteropServices.CharSet.Unicode)] public static extern int AddFontResourceW(string path);'
    [void][Matrix.FontLoader]::AddFontResourceW("$dir\$font")
}
& $python "$target\restore-theme.py"
if($LASTEXITCODE){throw 'Theme update failed.'}
if($Intro){New-Item -ItemType File "$target\intro.on" -Force | Out-Null}
$s=$ws.CreateShortcut($link)
$s.TargetPath="$env:WINDIR\System32\WindowsPowerShell\v1.0\powershell.exe"
$s.Arguments='-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+$target+'\Start-CodexMatrix.ps1"'
$s.WorkingDirectory=$target
$s.IconLocation="$($pkg.InstallLocation)\app\ChatGPT.exe,0"
$s.Save()
Write-Host "Installed $link"
if(!$TestInstall -and !$NoLaunch){Start-Process -FilePath $link}

