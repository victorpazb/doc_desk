export const DEFAULT_HTML_TEMPLATE = `<!DOCTYPE html>
<html lang="pt-br">
<head>
<meta charset="utf-8">
<title>Ficha Anestésica</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: -apple-system, system-ui, sans-serif; color: #1a1a1a; font-size: 12px; }
  h1 { font-size: 18px; margin: 0 0 4px; }
  h2 { font-size: 13px; margin: 16px 0 6px; padding-bottom: 4px; border-bottom: 1px solid #ddd; }
  .header { display: flex; justify-content: space-between; border-bottom: 2px solid #1a1a1a; padding-bottom: 8px; }
  .meta { font-size: 11px; color: #666; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th, td { border: 1px solid #ddd; padding: 4px 6px; text-align: left; }
  th { background: #f5f5f5; font-weight: 600; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 24px; margin-top: 6px; }
  .field label { font-weight: 600; color: #555; }
  .signature { margin-top: 40px; text-align: center; }
  .signature .line { border-top: 1px solid #1a1a1a; width: 60%; margin: 40px auto 4px; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>Ficha Anestésica</h1>
      <div class="meta">{{hospital}}</div>
    </div>
    <div class="meta">
      Gerada em {{generatedAt}}<br>
      ID: {{recordId}}
    </div>
  </div>

  <h2>Paciente</h2>
  <div class="grid">
    <div class="field"><label>Nome:</label> {{patient.fullName}}</div>
    <div class="field"><label>CPF:</label> {{patient.cpf}}</div>
    <div class="field"><label>Nascimento:</label> {{patient.birthDate}}</div>
    <div class="field"><label>Sexo:</label> {{patient.sex}}</div>
  </div>

  <h2>Procedimento</h2>
  <div class="grid">
    <div class="field"><label>Procedimento:</label> {{procedure}}</div>
    <div class="field"><label>Tipo de anestesia:</label> {{anesthesiaType}}</div>
    <div class="field"><label>Agendado para:</label> {{scheduledAt}}</div>
    <div class="field"><label>Médico:</label> {{doctor.name}} ({{doctor.crm}})</div>
  </div>

  <h2>Medicações</h2>
  {{#if medications.length}}
  <table>
    <thead><tr><th>Hora</th><th>Medicamento</th><th>Dose</th><th>Via</th></tr></thead>
    <tbody>
      {{#each medications}}
      <tr><td>{{time}}</td><td>{{name}}</td><td>{{dose}}</td><td>{{route}}</td></tr>
      {{/each}}
    </tbody>
  </table>
  {{else}}<p>Nenhuma medicação registrada.</p>{{/if}}

  <h2>Sinais Vitais</h2>
  {{#if vitalSigns.length}}
  <table>
    <thead><tr><th>Hora</th><th>FC</th><th>PA</th><th>SpO₂</th><th>Temp</th></tr></thead>
    <tbody>
      {{#each vitalSigns}}
      <tr><td>{{time}}</td><td>{{hr}}</td><td>{{bp}}</td><td>{{spo2}}</td><td>{{temp}}</td></tr>
      {{/each}}
    </tbody>
  </table>
  {{else}}<p>Nenhum sinal vital registrado.</p>{{/if}}

  {{#if observations}}
  <h2>Observações</h2>
  <p>{{observations}}</p>
  {{/if}}

  <div class="signature">
    <div class="line"></div>
    {{doctor.name}}<br>{{doctor.crm}}
  </div>
</body>
</html>`;
