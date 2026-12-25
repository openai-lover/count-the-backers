// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;
import {Backers, ClubFactory, Terms} from "../contracts/Backers.sol";
import {IPortal} from "src/flap/IPortal.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Clones} from "@openzeppelin/contracts/proxy/Clones.sol";
import {Semaphore} from "@semaphore-protocol/contracts/Semaphore.sol";
import {ISemaphore} from "@semaphore-protocol/contracts/interfaces/ISemaphore.sol";
import {ISemaphoreVerifier} from "@semaphore-protocol/contracts/interfaces/ISemaphoreVerifier.sol";
import {SemaphoreVerifier} from "@semaphore-protocol/contracts/base/SemaphoreVerifier.sol";

interface Vm {
    struct Log {
        bytes32[] topics;
        bytes data;
        address emitter;
    }
    function recordLogs() external;
    function getRecordedLogs() external returns (Log[] memory);
    function deal(address, uint256) external;
    function prank(address) external;
    function expectRevert() external;
    function expectRevert(bytes4) external;
    function warp(uint256) external;
    function readFile(string calldata) external view returns (string memory);
    function parseJsonBytes(string calldata, string calldata) external pure returns (bytes memory);
}

interface Lens {
    struct Launch {
        uint8 kind;
        uint8 version;
        uint8 venue;
        uint8 dex;
        uint8 quoteType;
        address quote;
        uint8 status;
        uint256 supply;
        uint256 pending;
        address pool;
        uint8 poolType;
        bytes data;
        uint256 total;
    }

    struct Plan {
        address asset;
        uint256 price;
        uint256 quantity;
        uint256 seeded;
        uint256 total;
        address vault;
    }

    struct Result {
        bool graduate;
        uint256 graduateFloor;
        uint256 raised;
        uint16 bps;
        bool create;
        uint256 createFloor;
    }
    function getLaunchToken(address) external view returns (Launch memory);
    function graduationFloorV2ForLauncher(Plan calldata, address) external view returns (Result memory);
    function launchQuoteConfig(uint8, address) external view returns (bool, uint256);
}

contract ClubTest {
    Vm constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address constant portal = 0x000042108465206185A077Edc3F3fd2b49060000;
    IPortal constant hub = IPortal(portal);
    event log_named_address(string key, address val);
    event log_named_uint(string key, uint256 val);

    function wallet(uint256 i) internal pure returns (address) {
        return address(uint160(0xa11000 + i));
    }

    function saltFor(uint256 r) internal pure returns (bytes32) {
        for (uint256 i = (r << 128);; i++) {
            bytes32 s = bytes32(i);
            if (
                uint16(
                        uint160(
                            Clones.predictDeterministicAddress(0x7777c57ff7dc441c1715b2e36fa581c48B782222, s, portal)
                        )
                    ) == 0x7777
            ) return s;
        }
    }

    function test_threeRounds() external {
        require(block.chainid == 97);
        bytes memory v = vm.parseJsonBytes(vm.readFile("fixtures/vectors.json"), ".vectors");
        (uint256[] memory leaves, ISemaphore.SemaphoreProof[] memory proofs) =
            abi.decode(v, (uint256[], ISemaphore.SemaphoreProof[]));
        Semaphore sem = new Semaphore(ISemaphoreVerifier(address(new SemaphoreVerifier())));
        uint256 group = sem.createGroup();
        sem.addMembers(group, leaves);
        vm.prank(address(0x35c013));
        ClubFactory factory = new ClubFactory(sem);
        emit log_named_address("Factory", address(factory));
        require(address(factory) == 0x8d227978cac2CC688bA9DA85Aa367F4Cff60a405, "Unexpected fixture address");
        (bool enabled, uint256 price) = Lens(portal).launchQuoteConfig(0, address(0));
        require(enabled && price > 0);
        uint256 unit = 2000e36 / price / 20;
        for (uint256 r = 1; r <= 3; r++) {
            Terms memory t = Terms(
                bytes32(r),
                saltFor(r),
                group,
                sem.getMerkleTreeRoot(group),
                unit,
                r == 3 ? 2500 : 5000,
                block.timestamp + 60,
                block.timestamp + 120,
                block.timestamp + 180
            );
            uint256 fee = hub.SALT_LOCK_FEE();
            vm.deal(address(this), fee);
            Backers b = Backers(hub.newLauncher{value: fee}(address(factory), abi.encode(t)));
            require(hub.getLauncher(address(b)).launcherFactory == address(factory));
            emit log_named_address("Registered Launcher", address(b));
            for (uint256 i = 0; i < 20; i++) {
                vm.deal(wallet(i), unit);
                vm.prank(wallet(i));
                b.deposit{value: unit}();
            }
            require(b.raised() == 20 * unit && b.token() == address(0));
            vm.warp(t.fundBy);
            for (uint256 i = 0; i < 15; i++) {
                ISemaphore.SemaphoreProof memory p = proofs[(r - 1) * 16 + i];
                require(sem.verifyProof(group, p), "proof rejected");
                if (i == 14 && r == 2) vm.expectRevert(Backers.AlreadyCounted.selector);
                vm.prank(wallet(i));
                b.endorse(p);
            }
            vm.expectRevert(Backers.AlreadyCounted.selector);
            vm.prank(wallet(0));
            b.endorse(proofs[(r - 1) * 16 + 15]);
            vm.expectRevert();
            vm.prank(wallet(16));
            b.endorse(proofs[0]);
            vm.warp(t.closeAt);
            b.close();
            emit log_named_uint("Endorsements", b.votes());
            Lens.Result memory result = Lens(portal)
                .graduationFloorV2ForLauncher(
                    Lens.Plan(address(0), price, unit * 20, 1_000_000 ether - b.reserve(), 1_000_000 ether, address(0)),
                    address(b)
                );
            require(result.create == (r != 3) && !result.graduate);
            emit log_named_uint("Create floor USD", result.createFloor / 1e18);
            if (r == 1) {
                vm.recordLogs();
                b.launch();
                Vm.Log[] memory logs = vm.getRecordedLogs();
                bool launched;
                bool distributed;
                bool graduated;
                for (uint256 i = 0; i < logs.length; i++) {
                    if (logs[i].topics.length == 0) continue;
                    bytes32 key = logs[i].topics[0];
                    if (
                        logs[i].emitter == portal
                            && key == keccak256("FlapDirectLaunched(address,uint8,address,bytes32,bytes)")
                    ) launched = true;
                    if (logs[i].emitter == portal && key == keccak256("FlapTokenGraduated(address)")) graduated = true;
                    if (
                        logs[i].emitter == address(b)
                            && key == keccak256("FlapDistributionInitialized(address,uint256)")
                    ) {
                        distributed = true;
                    }
                }
                require(launched && distributed && !graduated, "events");
                require(b.votes() == 15 && b.status() == Backers.Status.Launched);
                require(Lens(portal).getLaunchToken(b.token()).pool == b.pool());
                emit log_named_address("Token", b.token());
                emit log_named_address("Pool", b.pool());
                uint256 deadLP = IERC20(b.pool()).balanceOf(address(0xdead));
                require(deadLP > 0, "no LP at dead");
                emit log_named_uint("LP at dead address", deadLP);
                emit log_named_uint("Reserve", b.reserve());
                require(IERC20(b.token()).balanceOf(b.pool()) == 500_000 ether);
                vm.expectRevert();
                b.launch();
                vm.expectRevert();
                b.expire();
            } else if (r == 2) {
                require(b.votes() == 14 && b.status() == Backers.Status.Refundable);
                vm.expectRevert(Backers.Unavailable.selector);
                b.launch();
            } else {
                require(b.status() == Backers.Status.Ready && b.votes() == 15);
                vm.expectRevert();
                b.launch();
                vm.warp(t.launchBy);
                vm.expectRevert(Backers.Unavailable.selector);
                b.launch();
                b.expire();
            }
            for (uint256 i = 0; i < 20; i++) {
                vm.prank(wallet(i));
                b.claim();
                if (r == 1) require(IERC20(b.token()).balanceOf(wallet(i)) == b.reserve() / 20);
                else require(wallet(i).balance == unit);
            }
            vm.prank(wallet(0));
            vm.expectRevert(Backers.Unavailable.selector);
            b.claim();
            require(r == 1 ? b.distributed() == b.reserve() : b.returned() == b.raised());
            emit log_named_uint("Held after claims", address(b).balance);
        }
    }
}
