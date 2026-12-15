<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>{{ $titulo }}</title>
<style>
  @page { margin: 28px 32px 40px; }
  body { font-family: DejaVu Sans, sans-serif; font-size: 10px; color: #1f2a1f; }
  .topo { border-bottom: 3px solid #0B3D1E; padding-bottom: 8px; margin-bottom: 14px; }
  .marca { color: #0B3D1E; font-size: 20px; font-weight: bold; }
  .marca span { color: #4CAF50; }
  .slogan { color: #4CAF50; font-size: 8px; letter-spacing: 2px; }
  h1 { font-size: 15px; color: #0B3D1E; margin: 0 0 4px; }
  .meta { color: #555; font-size: 9px; }
  table { width: 100%; border-collapse: collapse; margin-top: 10px; }
  th { background: #0B3D1E; color: #fff; text-align: left; padding: 5px 6px; font-size: 9px; }
  td { padding: 4px 6px; border-bottom: 1px solid #e3e8d8; }
  tr:nth-child(even) td { background: #F4F6E9; }
  .cards td { background: #D9E7C4; border: 4px solid #fff; padding: 8px; font-size: 11px; }
  .cards b { display: block; font-size: 16px; color: #0B3D1E; }
  .rodape { position: fixed; bottom: -24px; left: 0; right: 0; font-size: 8px; color: #888; text-align: center; }
  .num { text-align: right; }
</style>
</head>
<body>
  <div class="topo">
    <table style="margin:0"><tr>
      <td style="border:0;background:none;padding:0"><div class="marca">Agro<span>Track</span></div><div class="slogan">CONTROLE TOTAL NO CAMPO</div></td>
      <td style="border:0;background:none;padding:0;text-align:right">
        <h1>{{ $titulo }}</h1>
        <div class="meta">{{ $propriedade?->nome }} @if($propriedade?->codigo_estabelecimento) · Cód. estabelecimento {{ $propriedade->codigo_estabelecimento }} @endif</div>
        <div class="meta">Gerado em {{ $geradoEm }}</div>
      </td>
    </tr></table>
  </div>
  @yield('conteudo')
  <div class="rodape">AgroTrack · {{ $titulo }} · {{ $geradoEm }}</div>
</body>
</html>
