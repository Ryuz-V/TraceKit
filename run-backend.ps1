& (Join-Path $PSScriptRoot "run-py.ps1") -m uvicorn research_intelligence.api:app --host 127.0.0.1 --port 8000 --reload
exit $LASTEXITCODE
