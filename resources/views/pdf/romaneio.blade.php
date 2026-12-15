@extends('pdf.layout')
@section('conteudo')
@php $f = fn ($v, $c = 2) => number_format((float) $v, $c, ',', '.'); @endphp
<table class="cards"><tr>
  <td>Data<b>{{ $venda->data->format('d/m/Y') }}</b></td>
  <td>Animais<b>{{ $venda->quantidade_animais }}</b></td>
  <td>Tipo<b style="font-size:11px">{{ $tipos[$venda->tipo_venda] ?? $venda->tipo_venda }}</b></td>
  <td>Valor líquido<b>R$ {{ $f($venda->valor_liquido) }}</b></td>
</tr></table>
<p><b>Comprador:</b> {{ $venda->comprador?->nome ?? 'Não informado' }} @if($venda->comprador?->cpf_cnpj) · {{ $venda->comprador->cpf_cnpj }} @endif
 @if($venda->gta) &nbsp; <b>GTA:</b> {{ $venda->gta }} @endif @if($venda->nota_fiscal) &nbsp; <b>NF:</b> {{ $venda->nota_fiscal }} @endif
 @if($venda->status === 'cancelada') &nbsp; <b style="color:#c0392b">VENDA CANCELADA</b> @endif</p>
<table>
  <thead><tr><th>#</th><th>Brinco fazenda</th><th>Brinco CIDASC</th><th>Sexo</th><th>Raça</th><th class="num">Peso (kg)</th><th class="num">Valor (R$)</th></tr></thead>
  <tbody>
  @foreach($venda->itens as $i => $it)
    <tr><td>{{ $i + 1 }}</td><td><b>{{ $it->animal?->brinco }}</b></td><td>{{ $it->animal?->brinco_cidasc }}</td><td>{{ $it->animal?->sexo === 'M' ? 'Macho' : 'Fêmea' }}</td>
      <td>{{ $it->animal?->raca?->nome }}</td><td class="num">{{ $it->peso_vivo_fazenda_kg ? $f($it->peso_vivo_fazenda_kg, 1) : '' }}</td><td class="num">{{ $f($it->valor) }}</td></tr>
  @endforeach
  </tbody>
</table>
<table style="width:55%;margin-left:45%">
  @if($venda->peso_vivo_fazenda_kg)<tr><td>Peso vivo na fazenda</td><td class="num">{{ $f($venda->peso_vivo_fazenda_kg, 1) }} kg</td></tr>@endif
  @if($venda->peso_vivo_embarque_kg)<tr><td>Peso de embarque (quebra {{ $f($venda->quebra_percentual) }}%)</td><td class="num">{{ $f($venda->peso_vivo_embarque_kg, 1) }} kg</td></tr>@endif
  @if($venda->peso_carcaca_fria_kg)<tr><td>Carcaça (rendimento {{ $f($venda->rendimento_carcaca) }}%)</td><td class="num">{{ $f($venda->peso_carcaca_fria_kg, 1) }} kg · {{ $f($venda->arrobas) }} @</td></tr>@endif
  @if($venda->preco_cabeca)<tr><td>Preço por cabeça</td><td class="num">R$ {{ $f($venda->preco_cabeca) }}</td></tr>@endif
  @if($venda->preco_kg)<tr><td>Preço por kg</td><td class="num">R$ {{ $f($venda->preco_kg) }}</td></tr>@endif
  @if($venda->preco_arroba)<tr><td>Preço da arroba</td><td class="num">R$ {{ $f($venda->preco_arroba) }}</td></tr>@endif
  <tr><td><b>Valor bruto</b></td><td class="num"><b>R$ {{ $f($venda->valor_bruto) }}</b></td></tr>
  @if($venda->desconto_funrural > 0)<tr><td>(−) Funrural {{ $f($venda->funrural_percentual) }}%</td><td class="num">R$ {{ $f($venda->desconto_funrural) }}</td></tr>@endif
  @if($venda->desconto_frete > 0)<tr><td>(−) Frete</td><td class="num">R$ {{ $f($venda->desconto_frete) }}</td></tr>@endif
  @if($venda->desconto_comissao > 0)<tr><td>(−) Comissão</td><td class="num">R$ {{ $f($venda->desconto_comissao) }}</td></tr>@endif
  @if($venda->outros_descontos > 0)<tr><td>(−) Outros descontos</td><td class="num">R$ {{ $f($venda->outros_descontos) }}</td></tr>@endif
  @if($venda->bonificacoes > 0)<tr><td>(+) Bonificação {{ $venda->bonificacao_descricao }}</td><td class="num">R$ {{ $f($venda->bonificacoes) }}</td></tr>@endif
  <tr><td><b>Valor líquido</b></td><td class="num"><b>R$ {{ $f($venda->valor_liquido) }}</b></td></tr>
  @if($venda->vencimento)<tr><td>Recebimento previsto</td><td class="num">{{ $venda->vencimento->format('d/m/Y') }}</td></tr>@endif
</table>
@if($venda->carencia_confirmada)<p style="color:#c0392b"><b>Atenção:</b> venda registrada com animal em período de carência, por confirmação do usuário.</p>@endif
@if($venda->observacoes)<p><b>Observações:</b> {{ $venda->observacoes }}</p>@endif
@endsection
