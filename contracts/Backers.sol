// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;
import {LauncherBase} from "src/flap/LauncherBase.sol";
import {LauncherFactoryBase} from "src/flap/LauncherFactoryBase.sol";
import {LauncherDescription} from "src/flap/LauncherHelper.sol";
import {LaunchExtensionHelper} from "src/flap/LaunchExtensionHelper.sol";
import {LauncherDataSchema, FieldDescriptor} from "src/flap/IVaultSchemas.sol";
import {IPortal, IPortalTypes} from "src/flap/IPortal.sol";
import {IStrategy} from "src/flap/IStrategy.sol";
import {Distribution, DistributionTarget} from "src/flap/Distribution.sol";
import {ISemaphore} from "@semaphore-protocol/contracts/interfaces/ISemaphore.sol";
import {ISemaphoreGroups} from "@semaphore-protocol/contracts/interfaces/ISemaphoreGroups.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

struct Terms {
    bytes32 round;
    bytes32 salt;
    uint256 group;
    uint256 root;
    uint256 unit;
    uint256 poolBps;
    uint256 fundBy;
    uint256 closeAt;
    uint256 launchBy;
}

contract Backers is LauncherBase, IStrategy {
    using SafeERC20 for IERC20;
    enum Status {
        Open,
        Ready,
        Launching,
        Launched,
        Refundable
    }
    Status public status;
    address public immutable hub;
    address public immutable creator;
    ISemaphore public immutable semaphore;
    Terms public terms;
    uint256 constant SUPPLY = 1_000_000 ether;
    bytes32 public immutable policy;
    uint256 public immutable scope;
    mapping(address => bool) public funded;
    mapping(address => bool) public endorsed;
    mapping(uint256 => bool) public used;
    mapping(address => bool) public claimed;
    uint256 public votes;
    uint256 public raised;
    uint256 public returned;
    uint256 public distributed;
    address public token;
    address public pool;
    event Deposit(address indexed from, uint256 value);
    event Endorsed(address indexed wallet, uint256 nullifier);
    event Closed(Status state);
    event Launched(address indexed token, address pool);
    event Claimed(address indexed wallet, address asset, uint256 amount);
    error AlreadyCounted();
    error Unavailable();

    constructor(address portal, address by, ISemaphore verifier, Terms memory t) payable {
        require(
            block.chainid == 97 && t.round != 0 && t.salt != 0 && t.unit > 0 && (t.poolBps == 5000 || t.poolBps == 2500)
        );
        require(block.timestamp < t.fundBy && t.fundBy < t.closeAt && t.closeAt < t.launchBy);
        require(t.root != 0 && ISemaphoreGroups(address(verifier)).getMerkleTreeRoot(t.group) == t.root);
        require(msg.value == IPortal(portal).SALT_LOCK_FEE());
        terms = t;
        creator = by;
        hub = portal;
        semaphore = verifier;
        policy = keccak256(
            abi.encode(
                "ctb/1",
                block.chainid,
                portal,
                by,
                verifier,
                t,
                address(0),
                15,
                20,
                SUPPLY,
                300,
                500,
                "explicit pro rata"
            )
        );
        scope = uint256(keccak256(abi.encode("ctb/1", block.chainid, address(this))));
        IPortal(portal).lockSalt{value: msg.value}(t.salt, 0);
    }

    function _getHub() internal view override returns (address) {
        return hub;
    }

    function _description() internal view override returns (LauncherDescription memory d) {
        d.name = "Club Edition";
        d.symbol = "CLUB";
        d.targetRaise = terms.unit * 20;
        d.poolTokenRatio = terms.poolBps * 1e14;
        d.titleEn = "Count the Backers";
        d.summaryEn = "Twenty deposits. Fifteen distinct member endorsements. Pro rata reserve or principal refund.";
    }

    function deposit() external payable {
        require(
            block.timestamp < terms.fundBy && !funded[msg.sender] && raised < 20 * terms.unit && msg.value == terms.unit
        );
        raised += msg.value;
        funded[msg.sender] = true;
        emit Deposit(msg.sender, msg.value);
    }

    function endorse(ISemaphore.SemaphoreProof calldata p) external {
        require(block.timestamp >= terms.fundBy && block.timestamp < terms.closeAt && funded[msg.sender]);
        require(
            p.scope == scope && p.merkleTreeRoot == terms.root
                && p.message == uint256(keccak256(abi.encode(terms.round, msg.sender, "endorse")))
        );
        require(semaphore.verifyProof(terms.group, p));
        if (used[p.nullifier] || endorsed[msg.sender]) revert AlreadyCounted();
        used[p.nullifier] = true;
        endorsed[msg.sender] = true;
        ++votes;
        emit Endorsed(msg.sender, p.nullifier);
    }

    function close() external {
        require(block.timestamp >= terms.closeAt && status == Status.Open);
        status = raised == terms.unit * 20 && votes >= 15 && block.timestamp < terms.launchBy
            ? Status.Ready
            : Status.Refundable;
        emit Closed(status);
    }

    function expire() external {
        require(status == Status.Ready && block.timestamp >= terms.launchBy);
        status = Status.Refundable;
        emit Closed(status);
    }

    function reserve() public view returns (uint256) {
        return SUPPLY - SUPPLY * terms.poolBps / 10000;
    }

    function launch() external {
        if (status != Status.Ready || block.timestamp >= terms.launchBy) revert Unavailable();
        status = Status.Launching;
        IPortalTypes.CreateTaxTokenParams memory p;
        p.name = "Club Edition";
        p.symbol = "CLUB";
        p.meta = "Synthetic club test";
        p.totalSupply = SUPPLY;
        p.salt = terms.salt;
        p.poolQuote = raised;
        p.poolToken = SUPPLY - reserve();
        p.buyTaxRate = 300;
        p.sellTaxRate = 500;
        p.taxDuration = 30 days;
        p.antiFarmerDuration = 1 days;
        p.feeConfigs = new IPortalTypes.FeeConfig[](1);
        p.feeConfigs[0] = IPortalTypes.FeeConfig(IPortalTypes.FeeSlotType.DEFLATION, 10000, "");
        (p.extensionID, p.extensionData) = LaunchExtensionHelper.encodeCreator(creator);
        Distribution memory d = Distribution(DistributionTarget.EXPLICIT, address(this), uint128(reserve()), "");
        IPortalTypes.CreatorBuyParams memory buy;
        (address issued, address pair) = IPortal(hub).launchTaxTokenV2{value: raised}(p, d, buy);
        require(
            issued == token && issued != address(0) && pair.code.length > 0
                && IERC20(issued).balanceOf(address(this)) == reserve()
        );
        pool = pair;
        status = Status.Launched;
        emit Launched(issued, pair);
    }

    function initializeDistribution(address issued, uint256 amount, bytes calldata, bytes32) external override onlyHub {
        require(status == Status.Launching && token == address(0) && issued != address(0) && amount == reserve());
        token = issued;
        IERC20(issued).safeTransferFrom(hub, address(this), amount);
        require(IERC20(issued).balanceOf(address(this)) == amount);
        emit FlapDistributionInitialized(issued, amount);
    }

    function claim() external {
        if (!funded[msg.sender] || claimed[msg.sender]) revert Unavailable();
        claimed[msg.sender] = true;
        if (status == Status.Launched) {
            uint256 amount = reserve() / 20;
            distributed += amount;
            IERC20(token).safeTransfer(msg.sender, amount);
            emit Claimed(msg.sender, token, amount);
        } else if (status == Status.Refundable) {
            returned += terms.unit;
            (bool ok,) = msg.sender.call{value: terms.unit}("");
            require(ok);
            emit Claimed(msg.sender, address(0), terms.unit);
        } else {
            revert Unavailable();
        }
    }
}

contract ClubFactory is LauncherFactoryBase {
    ISemaphore public immutable semaphore;
    mapping(bytes32 => bool) public registered;

    constructor(ISemaphore s) {
        require(block.chainid == 97 && address(s).code.length > 0);
        semaphore = s;
    }

    function upgradeVaultImplementation(address) external pure override {
        revert("Immutable");
    }

    function launcherDataSchema() external pure override returns (LauncherDataSchema memory s) {
        s.description = "Fixed club policy. ABI encode Terms.";
        s.fields = new FieldDescriptor[](9);
        string[9] memory labels = ["round", "salt", "group", "root", "unit", "poolBps", "fundBy", "closeAt", "launchBy"];
        for (uint256 i = 0; i < 9; ++i) {
            s.fields[i] = FieldDescriptor(labels[i], i < 2 ? "bytes32" : "uint256", labels[i], i == 4 ? 18 : 0);
        }
    }

    function _newLauncher(address by, bytes calldata encoded) internal override returns (address) {
        Terms memory t = abi.decode(encoded, (Terms));
        bytes32 key = keccak256(abi.encode(by, t.round));
        require(!registered[key]);
        registered[key] = true;
        return address(new Backers{value: msg.value}(_getHub(), by, semaphore, t));
    }
}
