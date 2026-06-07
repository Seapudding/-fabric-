#!/bin/bash
# Start a real Hyperledger Fabric test network through fabric-samples.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
TEST_NETWORK_DIR="${FABRIC_TEST_NETWORK_DIR:-$REPO_ROOT/../fabric-samples/test-network}"

if [ ! -x "$TEST_NETWORK_DIR/network.sh" ]; then
  echo "Cannot find Fabric test-network at: $TEST_NETWORK_DIR"
  echo "Set FABRIC_TEST_NETWORK_DIR to the fabric-samples/test-network directory."
  exit 1
fi

echo "=== Starting Hyperledger Fabric test-network ==="
echo "test-network: $TEST_NETWORK_DIR"

cd "$TEST_NETWORK_DIR"
./network.sh up -ca -s couchdb

echo ""
echo "=== Fabric network is running ==="
echo "Next: fabric-network/scripts/create-channel.sh score-channel"
