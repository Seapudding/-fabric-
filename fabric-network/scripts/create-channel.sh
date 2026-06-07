#!/bin/bash
# Create and join a Fabric channel on fabric-samples/test-network.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
TEST_NETWORK_DIR="${FABRIC_TEST_NETWORK_DIR:-$REPO_ROOT/../fabric-samples/test-network}"
CHANNEL_NAME="${1:-score-channel}"

if [ ! -x "$TEST_NETWORK_DIR/network.sh" ]; then
  echo "Cannot find Fabric test-network at: $TEST_NETWORK_DIR"
  echo "Set FABRIC_TEST_NETWORK_DIR to the fabric-samples/test-network directory."
  exit 1
fi

echo "=== Creating Fabric channel: $CHANNEL_NAME ==="
cd "$TEST_NETWORK_DIR"
./network.sh createChannel -c "$CHANNEL_NAME"

echo ""
echo "=== Channel created ==="
echo "Next: fabric-network/scripts/deploy-chaincode.sh $CHANNEL_NAME"
