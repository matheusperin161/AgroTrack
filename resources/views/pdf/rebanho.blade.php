@extends('pdf.layout')
@section('conteudo')
<table class="cards"><tr>
  <td><b>{{ $animais->count() }}</b>cabeças</td>
  <td><b>{{ number_format($pesoMedio, 1, ',', '.') }} kg</b>peso médio</td>
  @foreach($porCategoria->take(4) as $cat => $qtd)
    <td><b>{{ $qtd }}</b>{{ $cat ?: 'Sem idade' }}</td>
  @endforeach
</tr></table>
<table>
  <thead><tr><th>Brinco</th><th>Brinco CIDASC</th><th>Tatuagem</th><th>Nome</th><th>Sexo</th><th>Categoria</th><th>Idade</th><th>Raça</th><th>Lote</th><th>Pasto</th><th class="num">Peso (kg)</th><th class="num">@</th><th>Status</th></tr></thead>
  <tbody>
  @foreach($animais as $a)
    <tr>
      <td><b>{{ $a['brinco'] }}</b></td><td>{{ $a['brinco_cidasc'] ?? '' }}</td><td>{{ $a['tatuagem'] ?? '' }}</td><td>{{ $a['nome'] }}</td><td>{{ $a['sexo'] === 'M' ? 'Macho' : 'Fêmea' }}</td>
      <td>{{ $a['categoria_rotulo'] }}</td><td>{{ $a['idade_meses'] !== null ? $a['idade_meses'].' m' : '' }}</td>
      <td>{{ $a['raca'] }}</td><td>{{ $a['lote'] }}</td><td>{{ $a['pasto'] }}</td>
      <td class="num">{{ $a['peso_atual'] ? number_format($a['peso_atual'], 1, ',', '.') : '' }}</td>
      <td class="num">{{ $a['arrobas'] ? number_format($a['arrobas'], 2, ',', '.') : '' }}</td>
      <td>{{ $a['status_rotulo'] }}</td>
    </tr>
  @endforeach
  </tbody>
</table>
@endsection
