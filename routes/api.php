<?php

use App\Http\Controllers\Api\ApiController;
use Illuminate\Support\Facades\Route;

// Todas as rotas da API exigem o token de 64 caracteres (Configurações → Segurança)
// e têm limite de 60 requisições por minuto por token.
Route::prefix('v1')->middleware(['token.api', 'throttle:api'])->group(function () {
    Route::get('eu', [ApiController::class, 'eu']);
    Route::get('animais', [ApiController::class, 'animais']);
    Route::get('animais/{brinco}', [ApiController::class, 'animal']);
    Route::post('pesagens', [ApiController::class, 'pesagem']);
});

Route::fallback(fn () => response()->json(['message' => 'Rota da API não encontrada.'], 404));
