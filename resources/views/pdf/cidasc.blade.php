@extends('pdf.layout')
@section('conteudo')
<p>Estratificação do rebanho bovino ativo por faixa etária e sexo, para conferência e lançamento na atualização de rebanho junto à CIDASC (SIGEN+).</p>
<table>
  <thead><tr><th>Faixa etária</th><th class="num">Machos</th><th class="num">Fêmeas</th><th class="num">Total</th></tr></thead>
  <tbody>
  @foreach($linhas as $l)
    <tr><td>{{ $l['faixa'] }}</td><td class="num">{{ $l['machos'] }}</td><td class="num">{{ $l['femeas'] }}</td><td class="num"><b>{{ $l['total'] }}</b></td></tr>
  @endforeach
  <tr><td><b>Total</b></td><td class="num"><b>{{ collect($linhas)->sum('machos') }}</b></td><td class="num"><b>{{ collect($linhas)->sum('femeas') }}</b></td><td class="num"><b>{{ collect($linhas)->sum('total') }}</b></td></tr>
  </tbody>
</table>
<p class="meta" style="margin-top:14px">Confira as faixas com o modelo vigente da CIDASC antes de declarar. Este relatório não substitui a declaração oficial no SIGEN+.</p>
@endsection
