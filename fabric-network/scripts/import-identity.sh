#!/bin/bash
# Import Org1 User1 credentials from fabric-samples/test-network into the app wallet.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
TEST_NETWORK_DIR="${FABRIC_TEST_NETWORK_DIR:-$REPO_ROOT/../fabric-samples/test-network}"
WALLET_DIR="${FABRIC_WALLET_PATH:-$REPO_ROOT/wallet}"
IDENTITY="${FABRIC_IDENTITY:-appUser}"
MSP_ID="${FABRIC_MSP_ID:-Org1MSP}"
CONNECTION_PROFILE="$REPO_ROOT/fabric-network/connection-org1.json"

USER_MSP="$TEST_NETWORK_DIR/organizations/peerOrganizations/org1.example.com/users/User1@org1.example.com/msp"
CERT_PATH="$USER_MSP/signcerts/cert.pem"
KEY_PATH="$(find "$USER_MSP/keystore" -type f | head -n 1)"

if [ ! -f "$CERT_PATH" ] || [ ! -f "$KEY_PATH" ]; then
  echo "Cannot find Org1 User1 certificate/key under: $USER_MSP"
  echo "Run fabric-network/scripts/up.sh first."
  exit 1
fi

mkdir -p "$WALLET_DIR"
cp "$TEST_NETWORK_DIR/organizations/peerOrganizations/org1.example.com/connection-org1.json" "$CONNECTION_PROFILE"

node - "$CERT_PATH" "$KEY_PATH" "$WALLET_DIR" "$IDENTITY" "$MSP_ID" <<'NODE'
const fs = require('fs');
const path = require('path');

const [certPath, keyPath, walletDir, identity, mspId] = process.argv.slice(2);
const walletRecord = {
  credentials: {
    certificate: fs.readFileSync(certPath, 'utf8'),
    privateKey: fs.readFileSync(keyPath, 'utf8'),
  },
  mspId,
  type: 'X.509',
};

fs.writeFileSync(
  path.join(walletDir, `${identity}.id`),
  JSON.stringify(walletRecord, null, 2),
);
NODE

echo "Imported Fabric identity '$IDENTITY' into $WALLET_DIR"
echo "Copied connection profile to $CONNECTION_PROFILE"
