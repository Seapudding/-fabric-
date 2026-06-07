#!/bin/bash
# Build and deploy the anonymous-rating TypeScript chaincode.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
TEST_NETWORK_DIR="${FABRIC_TEST_NETWORK_DIR:-$REPO_ROOT/../fabric-samples/test-network}"
CHANNEL_NAME="${1:-score-channel}"
CHAINCODE_NAME="${CHAINCODE_NAME:-anonymous-rating-chaincode}"
CHAINCODE_PATH="${CHAINCODE_PATH:-$REPO_ROOT/chaincode/anonymous-rating}"
CHAINCODE_VERSION="${CHAINCODE_VERSION:-1.0}"
CHAINCODE_SEQUENCE="${CHAINCODE_SEQUENCE:-1}"

if [ ! -x "$TEST_NETWORK_DIR/network.sh" ]; then
  echo "Cannot find Fabric test-network at: $TEST_NETWORK_DIR"
  echo "Set FABRIC_TEST_NETWORK_DIR to the fabric-samples/test-network directory."
  exit 1
fi

echo "=== Building chaincode ==="
echo "chaincode: $CHAINCODE_PATH"
cd "$CHAINCODE_PATH"
if [ -f package-lock.json ]; then
  npm ci
else
  npm install
fi
npm run build

echo ""
echo "=== Deploying chaincode to channel $CHANNEL_NAME ==="
cd "$TEST_NETWORK_DIR"
./network.sh deployCC \
  -c "$CHANNEL_NAME" \
  -ccn "$CHAINCODE_NAME" \
  -ccp "$CHAINCODE_PATH" \
  -ccl typescript \
  -ccv "$CHAINCODE_VERSION" \
  -ccs "$CHAINCODE_SEQUENCE"

echo ""
echo "=== Chaincode deployed ==="
echo "chaincode: $CHAINCODE_NAME"
echo "channel:   $CHANNEL_NAME"
