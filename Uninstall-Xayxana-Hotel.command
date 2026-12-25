#!/bin/bash
cd "$(dirname "$0")"

echo "=============================================================="
echo "  ຖອນການຕິດຕັ້ງ (Uninstall) — Xayxana Hotel"
echo "  ລົບໄອຄ້ອນ ແລະ ແຄຊໃນເຄື່ອງ (ຂໍ້ມູນ Cloud / Firestore ຍັງປອດໄພ 100%)"
echo "=============================================================="

if ! command -v node >/dev/null 2>&1; then
  echo "[!] ຍັງບໍ່ພົບ Node.js ໃນເຄື່ອງ Mac ຂອງທ່ານ."
  echo "ກະລຸນາຕິດຕັ້ງ Node.js ຈາກ https://nodejs.org/ ກ່ອນແລ້ວລອງໃໝ່."
  read -p "ກົດ Enter ເພື່ອປິດ..."
  exit 1
fi

node uninstall-app.mjs --target=xayxana
echo ""
read -p "ກົດ Enter ເພື່ອປິດໜ້າຕ່າງ..."
