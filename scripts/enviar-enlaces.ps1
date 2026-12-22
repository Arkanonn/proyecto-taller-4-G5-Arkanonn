
param(
    [Parameter(Mandatory=$true)]
    [int]$eleccionId
)

$envFile = Join-Path (Get-Location) ".env.local"

$linea = Get-Content $envFile |
    Where-Object { $_ -match '^APP_URL=' } |
    Select-Object -First 1

if (!$linea) {
    Write-Host "No se encontro APP_URL" -ForegroundColor Red
    exit 1
}

$baseUrl = ($linea -replace '^APP_URL=', '').Trim().Trim('"').Trim("'")

$body = @{
    eleccionId = $eleccionId
} | ConvertTo-Json

try {
    Invoke-RestMethod `
        -Uri "$($baseUrl.TrimEnd('/'))/api/tokens/enviar-correos" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body
}
catch {
    Write-Host "Error al enviar los correos:" -ForegroundColor Red
    Write-Host $_.Exception.Message
    exit 1
}
