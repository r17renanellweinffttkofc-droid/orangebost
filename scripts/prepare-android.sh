#!/usr/bin/env bash
set -euo pipefail

echo "==> Build do frontend web (dist/)"
npm run build:client

echo "==> Verificando instalação do Capacitor CLI"
if [ ! -d "android" ]; then
  echo "==> Criando projeto nativo Android..."
  npx cap add android
fi

echo "==> Sincronizando arquivos web com o projeto Android..."
npx cap sync android

echo "==> Pronto! Para gerar o APK, abra com: npx cap open android"
echo "    Ou execute no diretório android/: ./gradlew assembleDebug"
