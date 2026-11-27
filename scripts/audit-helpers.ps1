# Test helpers for a local audit. Run `npm run dev`, then load with: . .\scripts\audit-helpers.ps1
function Invoke-Audit($text) {
    [IO.File]::WriteAllText("$env:TEMP\audit.json", (@{ mode = "text"; input = $text } | ConvertTo-Json))
    $out = curl.exe -s -X POST http://localhost:3000/api/audit -H "Content-Type: application/json" --data-binary "@$env:TEMP\audit.json"
    $event = $out | Where-Object { $_ -match '"type":"(result|error)"' } | Select-Object -Last 1 | ConvertFrom-Json
    if ($event.type -eq "result") { $event.data } else { $event }
}

function Test-Input($mode, $value) {
    [IO.File]::WriteAllText("$env:TEMP\t.json", (@{ mode = $mode; input = $value } | ConvertTo-Json))
    curl.exe -s -X POST http://localhost:3000/api/audit -H "Content-Type: application/json" --data-binary "@$env:TEMP\t.json"
}

function Show-Verdict($text) {
    $r = Invoke-Audit $text
    if ($r.type -eq "error") { $r | Format-List; return }
    $r.verdict.label
    $r.verdict.findings | Format-Table kind, text -Wrap
}