# Cria o atalho "Radar de Negócios" na Área de Trabalho, com o ícone do radar.
# Uso: clique com o botão direito neste arquivo > Executar com o PowerShell
#   ou: powershell -ExecutionPolicy Bypass -File scripts\criar-atalho.ps1
$raiz = Split-Path -Parent $PSScriptRoot
$area = [Environment]::GetFolderPath('Desktop')
$atalho = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $area 'Radar de Negócios.lnk'))
$atalho.TargetPath = Join-Path $raiz 'scripts\abrir-radar.cmd'
$atalho.WorkingDirectory = $raiz
$atalho.IconLocation = (Join-Path $raiz 'scripts\radar.ico') + ',0'
$atalho.Description = 'Abre o Radar de Negócios no navegador'
$atalho.WindowStyle = 7
$atalho.Save()
Write-Host "Atalho criado na Área de Trabalho: Radar de Negócios"
