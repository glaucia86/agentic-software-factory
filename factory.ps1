# Keep the current directory and pass the project path as a single argument.
$ErrorActionPreference = 'Stop'
$entry = Join-Path $PSScriptRoot 'motor/fabrica.mjs'
if ($args.Count -gt 1) {
    Write-Error 'factory.ps1 [project | --demo | --connections | --studio | --team | --version | --help]'
    exit 2
}
switch -CaseSensitive ([string]$args[0]) {
    '--version' { $parameters = @('--version') }
    '--studio' { $parameters = @('--studio') }
    '--team' { $parameters = @('--team') }
    '--connections' { $parameters = @('--connections') }
    '--help'    { $parameters = @('--help') }
    '--demo'    { $parameters = @('demo') }
    ''          { $parameters = @('assistente') }
    default     { $parameters = @('assistente', [string]$args[0]) }
}
& node $entry @parameters
exit $LASTEXITCODE
