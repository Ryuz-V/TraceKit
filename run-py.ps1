$src = Join-Path $PSScriptRoot "src"
$oldPyPath = $env:PYTHONPATH
$env:PYTHONPATH = if ($oldPyPath) { "$src;$oldPyPath" } else { $src }
$py = Join-Path $PSScriptRoot ".venv\Scripts\python.exe"
if (-not (Test-Path $py)) { $py = "python" }
try {
    & $py @args
    $code = $LASTEXITCODE
} finally {
    $env:PYTHONPATH = $oldPyPath
}
exit $code

