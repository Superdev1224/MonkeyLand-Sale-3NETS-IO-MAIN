// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

// Optimized interface extending IERC20 to include the decimals() function
interface IERC20Extended is IERC20 {
    function decimals() external view returns (uint8);
}

contract MonkyPresale is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20Extended;

    // Info of each stage.
    struct StageInfo {
        uint256 pricePerToken;
        uint256 stagePurchasedAmount;
        uint256 startTime;
        uint256 endTime;
        bool isPaused;
    }

    // Info of each user.
    struct UserInfo {
        uint256 usdcAmount;
        uint256 usdtAmount;
        uint256 nativeAmount;
        uint256 tokenAmount;
        uint256 bonusAmount;
        uint256 tokenClaimed;
        uint256 vestingLastTime;
    }

    // Info of each referrer
    struct ReferralInfo {
        uint256 usdcAmount;
        uint256 usdtAmount;
        uint256 nativeAmount;
    }

    uint256 public constant PRICE_DECIMALS = 10000;
    uint256 public constant QUOTE_DECIMALS = 1e18;
    uint256 public constant MONKY_TOKEN_DECIMALS = 1e6;

    uint256 public totalDepositedBalance = 0;
    uint256 public totalDepositedUsdcBalance = 0;
    uint256 public totalDepositedUsdtBalance = 0;
    uint256 public totalTokensSold = 0;

    uint256[] public purchaseBoosterPercent = [0, 300, 500, 700, 1000];
    uint256[] public purchaseBoosterInUSD = [200e18, 600e18, 1500e18, 3000e18];

    uint256[] private cliffPeriods = [3, 3, 3, 3, 3, 2, 2, 2];
    uint256[] private vestingPeriods = [12, 12, 10, 10, 8, 8, 6, 6];
    uint256[] private initialUnlockPercentage = [5, 7, 10, 12, 15, 18, 20, 20];

    uint256 public TimeUnit = 30 days;
    uint16 public referralCommissionRate = 1000;
    uint16 public constant MAXIMUM_REFERRAL_COMMISSION_RATE = 10000;
    uint8 public stageNumber = 0;

    address public WNATIVE_STABLE_POOL;
    address public USDC_COIN_ADDRESS;
    address public USDT_COIN_ADDRESS;
    address public WNATIVE_ADDRESS;
    address public TREASURY_ADDRESS;

    uint256 public claimStartTime = 0;
    StageInfo[] public stageInfo;

    mapping(address => mapping(uint256 => UserInfo)) public userInfo;
    mapping(address => bool) public isBlackList;
    mapping(address => bool) public operators;
    mapping(address => address) public referrers;
    mapping(address => uint256) public referralsCount;
    mapping(address => ReferralInfo) public referralInfo;

    modifier onlyOperator() {
        require(operators[msg.sender], "Operator: caller is not the operator");
        _;
    }

    modifier stageExists(uint256 _stageId) {
        require(_stageId < stageInfo.length, "MONKY:: Stage Sale Inexistant");
        _;
    }

    constructor(
        address _usdc,
        address _usdt,
        address _wnative,
        address _wnative_stable_pool
    ) Ownable(msg.sender) { // Pass msg.sender to the Ownable constructor
        require(_usdc != address(0), "MONKY:: Invalid zero address");
        require(_usdt != address(0), "MONKY:: Invalid zero address");
        require(_wnative != address(0), "MONKY:: Invalid zero address");
        require(
            _wnative_stable_pool != address(0),
            "MONKY:: Invalid zero address"
        );
        USDC_COIN_ADDRESS = _usdc;
        USDT_COIN_ADDRESS = _usdt;
        WNATIVE_ADDRESS = _wnative;
        WNATIVE_STABLE_POOL = _wnative_stable_pool;
        operators[msg.sender] = true;
    }

    receive() external payable {}

    function buy(address _referrer) external payable nonReentrant {
        uint256 _stageId = stageInfo.length - 1;
        StageInfo storage stage = stageInfo[_stageId];
        UserInfo storage user = userInfo[msg.sender][_stageId];

        require(!stage.isPaused, "MONKY:: Sale is paused");
        require(stage.startTime < block.timestamp, "MONKY:: Sale not started");
        require(stage.endTime > block.timestamp, "MONKY:: Sale ended");
        require(!isBlackList[msg.sender], "MONKY:: User is blacklisted");

        if (
            _referrer != address(0) &&
            _referrer != msg.sender &&
            referrers[msg.sender] == address(0)
        ) {
            referrers[msg.sender] = _referrer;
            referralsCount[_referrer]++;
        }

        address referrerAddr = referrers[msg.sender];
        if (referrerAddr != address(0)) {
            referralInfo[referrerAddr].nativeAmount +=
                (msg.value * referralCommissionRate) /
                MAXIMUM_REFERRAL_COMMISSION_RATE;
        }

        uint256 quoteInUsd = msg.value * getWnativePrice();
        uint8 boosterIndex = getBoosterIndex(quoteInUsd);
        uint256 tokenAmount = (quoteInUsd * PRICE_DECIMALS) /
            (stage.pricePerToken * 1e12);

        if (boosterIndex > 0) {
            uint256 extraBonusAmount = (tokenAmount *
                purchaseBoosterPercent[boosterIndex]) /
                MAXIMUM_REFERRAL_COMMISSION_RATE;
            tokenAmount += extraBonusAmount;
            user.bonusAmount += extraBonusAmount;
        }

        user.tokenAmount += tokenAmount;
        user.nativeAmount += msg.value;
        totalTokensSold += tokenAmount;
        totalDepositedBalance += msg.value;

        emit TokenBuy(msg.sender, _stageId, msg.value);
    }

    function buyWithUsdc(
        uint256 _usdcAmount,
        address _referrer
    ) external nonReentrant {
        uint256 _stageId = stageInfo.length - 1;
        StageInfo storage stage = stageInfo[_stageId];
        UserInfo storage user = userInfo[msg.sender][_stageId];

        require(!stage.isPaused, "MONKY:: Sale is paused");
        require(stage.startTime < block.timestamp, "MONKY:: Sale not started");
        require(stage.endTime > block.timestamp, "MONKY:: Sale ended");
        require(!isBlackList[msg.sender], "MONKY:: User is blacklisted");

        IERC20Extended usdc = IERC20Extended(USDC_COIN_ADDRESS);
        usdc.safeTransferFrom(msg.sender, address(this), _usdcAmount);

        if (
            _referrer != address(0) &&
            _referrer != msg.sender &&
            referrers[msg.sender] == address(0)
        ) {
            referrers[msg.sender] = _referrer;
            referralsCount[_referrer]++;
        }

        address referrerAddr = referrers[msg.sender];
        if (referrerAddr != address(0)) {
            referralInfo[referrerAddr].usdcAmount +=
                (_usdcAmount * referralCommissionRate) /
                MAXIMUM_REFERRAL_COMMISSION_RATE;
        }

        uint256 quoteInUsd = (_usdcAmount * QUOTE_DECIMALS) /
            (10 ** uint256(usdc.decimals())); // Use the optimized interface
        uint8 boosterIndex = getBoosterIndex(quoteInUsd);

        uint256 tokenAmount = (quoteInUsd * PRICE_DECIMALS) /
            (stage.pricePerToken * 1e12);

        if (boosterIndex > 0) {
            uint256 extraBonusAmount = (tokenAmount *
                purchaseBoosterPercent[boosterIndex]) /
                MAXIMUM_REFERRAL_COMMISSION_RATE;
            tokenAmount += extraBonusAmount;
            user.bonusAmount += extraBonusAmount;
        }

        user.tokenAmount += tokenAmount;
        user.usdcAmount += _usdcAmount;
        totalTokensSold += tokenAmount;
        totalDepositedUsdcBalance += _usdcAmount;

        emit TokenBuyWithStable(
            msg.sender,
            _stageId,
            USDC_COIN_ADDRESS,
            _usdcAmount
        );
    }

    function buyWithUsdt(
        uint256 _usdtAmount,
        address _referrer
    ) external nonReentrant {
        uint256 _stageId = stageInfo.length - 1;
        StageInfo storage stage = stageInfo[_stageId];
        UserInfo storage user = userInfo[msg.sender][_stageId];

        require(!stage.isPaused, "MONKY:: Sale is paused");
        require(stage.startTime < block.timestamp, "MONKY:: Sale not started");
        require(stage.endTime > block.timestamp, "MONKY:: Sale ended");
        require(!isBlackList[msg.sender], "MONKY:: User is blacklisted");

        IERC20Extended usdt = IERC20Extended(USDT_COIN_ADDRESS);
        usdt.safeTransferFrom(msg.sender, address(this), _usdtAmount);

        if (
            _referrer != address(0) &&
            _referrer != msg.sender &&
            referrers[msg.sender] == address(0)
        ) {
            referrers[msg.sender] = _referrer;
            referralsCount[_referrer]++;
        }

        address referrerAddr = referrers[msg.sender];
        if (referrerAddr != address(0)) {
            referralInfo[referrerAddr].usdtAmount +=
                (_usdtAmount * referralCommissionRate) /
                MAXIMUM_REFERRAL_COMMISSION_RATE;
        }

        uint256 quoteInUsd = (_usdtAmount * QUOTE_DECIMALS) /
            (10 ** uint256(usdt.decimals()));
        uint8 boosterIndex = getBoosterIndex(quoteInUsd);

        uint256 tokenAmount = (quoteInUsd * PRICE_DECIMALS) /
            (stage.pricePerToken * 1e12);

        if (boosterIndex > 0) {
            uint256 extraBonusAmount = (tokenAmount *
                purchaseBoosterPercent[boosterIndex]) /
                MAXIMUM_REFERRAL_COMMISSION_RATE;
            tokenAmount += extraBonusAmount;
            user.bonusAmount += extraBonusAmount;
        }

        user.tokenAmount += tokenAmount;
        user.usdtAmount += _usdtAmount;
        totalTokensSold += tokenAmount;
        totalDepositedUsdtBalance += _usdtAmount;

        emit TokenBuyWithStable(
            msg.sender,
            _stageId,
            USDT_COIN_ADDRESS,
            _usdtAmount
        );
    }

    function getBoosterIndex(uint256 quoteInUsd) public view returns (uint8) {
        if (quoteInUsd > purchaseBoosterInUSD[3]) return 4;
        if (quoteInUsd > purchaseBoosterInUSD[2]) return 3;
        if (quoteInUsd > purchaseBoosterInUSD[1]) return 2;
        if (quoteInUsd > purchaseBoosterInUSD[0]) return 1;
        return 0;
    }

    function getWnativePrice() public view returns (uint256) {
        IERC20Extended stableToken = IERC20Extended(USDT_COIN_ADDRESS);
        IERC20Extended wnativeToken = IERC20Extended(WNATIVE_ADDRESS);

        uint256 wnativeBalance = wnativeToken.balanceOf(WNATIVE_STABLE_POOL);
        uint256 stableBalance = stableToken.balanceOf(WNATIVE_STABLE_POOL);
        uint8 stableDecimals = stableToken.decimals(); // Use the optimized interface

        require(wnativeBalance > 0, "WNATIVE balance is zero");

        return
            (stableBalance) /
            ((wnativeBalance * (10 ** stableDecimals)) / 1e18);
    }

    function setBlackList(
        address[] memory addresses,
        bool value
    ) public onlyOwner {
        for (uint i = 0; i < addresses.length; i++) {
            isBlackList[addresses[i]] = value;
        }
    }

    function setTreasuryAddress(address _treasuryAddress) public onlyOwner {
        require(_treasuryAddress != address(0), "MONKY:: Invalid zero address");
        TREASURY_ADDRESS = _treasuryAddress;
    }

    function addStage(
        uint256 _pricePerToken,
        uint256 _startTime,
        uint256 _endTime
    ) public onlyOperator {
        require(_startTime > block.timestamp, "Monky:: Invalid Start Time");
        require(_endTime > _startTime, "Monky:: Invalid End Time");
        stageInfo.push(
            StageInfo({
                pricePerToken: _pricePerToken,
                stagePurchasedAmount: 0,
                startTime: _startTime,
                endTime: _endTime,
                isPaused: false
            })
        );

        stageNumber++;
    }

    function setStage(
        uint256 _stageId,
        uint256 _pricePerToken,
        uint256 _startTime,
        uint256 _endTime
    ) public onlyOperator stageExists(_stageId) {
        require(_startTime > block.timestamp, "Monky:: Invalid Start Time");
        require(_endTime > _startTime, "Monky:: Invalid End Time");
        stageInfo[_stageId].pricePerToken = _pricePerToken;
        stageInfo[_stageId].startTime = _startTime;
        stageInfo[_stageId].endTime = _endTime;
    }

    function extendStage(
        uint256 _stageId,
        uint256 _endTime
    ) public onlyOperator stageExists(_stageId) {
        require(_endTime > block.timestamp, "Monky:: Invalid End Time");
        stageInfo[_stageId].endTime = _endTime;
    }

    // Set the Time Unit
    function setTimeUnit(uint256 _setTimeUnit, uint256 _timeUnit) external onlyOperator {
        if (_setTimeUnit == 0) {
            TimeUnit = 2 minutes;
        } else if (_setTimeUnit == 1) {
            TimeUnit = 5 minutes;
        } else if (_setTimeUnit == 2) {
            TimeUnit = _timeUnit * 60;
        } else TimeUnit = 30 days;
    }

    // Set the claim start time
    function startClaim(uint256 _claimStart) external onlyOperator returns (bool) {
        require(
            _claimStart > stageInfo[stageInfo.length - 1].startTime &&
                _claimStart > block.timestamp,
            "Monky:: Invalid claim start time"
        );
        require(claimStartTime == 0, "Monky:: Claim already set");
        claimStartTime = _claimStart;
        emit ClaimStarted(_claimStart);
        return true;
    }

    // change the claim start time
    function changeClaimStartTime(
        uint256 _claimStart
    ) external onlyOperator returns (bool) {
        require(claimStartTime > 0, "Monky:: Initial claim data not set");
        require(
            _claimStart > stageInfo[stageInfo.length - 1].endTime,
            "Monky:: Sale in progress"
        );
        uint256 prevValue = claimStartTime;
        claimStartTime = _claimStart;
        emit ClaimStartUpdated(prevValue, _claimStart, block.timestamp);
        return true;
    }

    function claimableAmount(
        address _user,
        uint256 _stageId
    ) public view returns (uint256) {
        UserInfo storage user = userInfo[_user][_stageId];
        if (claimStartTime == 0 || user.tokenAmount == 0) return 0;

        uint256 initialUnlock = (user.tokenAmount *
            initialUnlockPercentage[_stageId]) / 100;
        uint256 stageVestingPeriod = vestingPeriods[_stageId];

        // Already claimed everything
        if (user.tokenAmount <= user.tokenClaimed) return 0;

        // Before cliff period ends
        uint256 cliffEndTime = claimStartTime +
            (cliffPeriods[_stageId] * TimeUnit);
        if (block.timestamp < cliffEndTime) {
            return user.vestingLastTime == 0 ? initialUnlock : 0;
        }

        uint256 elapsedVestingCycles = (block.timestamp - cliffEndTime) /
            TimeUnit +
            1;

        // Enforce one claim per day
        if (block.timestamp < user.vestingLastTime) return 0;

        uint256 vestedAmount;
        if (elapsedVestingCycles >= stageVestingPeriod) {
            vestedAmount = user.tokenAmount; // All tokens vested
        } else {
            uint256 linearVested = ((user.tokenAmount - initialUnlock) *
                elapsedVestingCycles) / stageVestingPeriod;
            vestedAmount = initialUnlock + linearVested;
        }

        if (vestedAmount <= user.tokenClaimed) return 0;

        return vestedAmount - user.tokenClaimed;
    }

    function getClaimableAmount(
        address _user
    ) external view returns (uint256[] memory) {
        uint256[] memory calculatedTokenClaimables = new uint256[](
            vestingPeriods.length
        );
        for (uint8 i = 0; i < vestingPeriods.length; i++) {
            calculatedTokenClaimables[i] = claimableAmount(_user, i);
        }
        return calculatedTokenClaimables;
    }

    function getUserTotalClaimableAmount(
        address _user
    ) external view returns (uint256) {
        uint256 totalClaimableAmount;

        for (uint8 i = 0; i < vestingPeriods.length; i++) {
            uint256 _stageClaimableAmount = claimableAmount(_user, i);
            totalClaimableAmount += _stageClaimableAmount;
        }
        return totalClaimableAmount;
    }

    function getUserTotalInfo(address _user) external view returns (uint256, uint256, uint256, uint256, uint256, uint256) {
        uint256 totalUsdcAmount = 0;
        uint256 totalUsdtAmount = 0;
        uint256 totalNativeAmount = 0;
        uint256 totalTokenAmount = 0;
        uint256 totalBonusAmount = 0;
        uint256 totalClaimedAmount = 0;
        for (uint256 i = 0; i < stageNumber; i++) {
            totalTokenAmount += userInfo[_user][i].tokenAmount;
            totalClaimedAmount += userInfo[_user][i].tokenClaimed;
            totalUsdcAmount += userInfo[_user][i].usdcAmount;
            totalUsdtAmount += userInfo[_user][i].usdtAmount;
            totalNativeAmount += userInfo[_user][i].nativeAmount;
        }
        return (totalUsdcAmount, totalUsdtAmount, totalNativeAmount, totalTokenAmount, totalBonusAmount, totalClaimedAmount);
    }

    function claimSucceed(
        address _user,
        uint256[] calldata _claimableAmounts
    ) external nonReentrant onlyOperator {
        require(_user != address(0), "MONKY: Invalid user address");
        require(
            _claimableAmounts.length == vestingPeriods.length,
            "MONKY: Invalid claimable amounts length"
        );

        for (uint8 i = 0; i < vestingPeriods.length; i++) {
            UserInfo storage user = userInfo[_user][i];

            if(_claimableAmounts[i] == 0) continue;
            require(
                _claimableAmounts[i] <= user.tokenAmount - user.tokenClaimed,
                "MONKY: Invalid claimable amount"
            );
            user.tokenClaimed += _claimableAmounts[i];
            user.vestingLastTime = block.timestamp;

            emit TokensClaimed(_user, _claimableAmounts[i], block.timestamp);
        }
    }

    function pauseStage(
        uint256 _stageId,
        bool _isPaused
    ) public onlyOperator stageExists(_stageId) {
        stageInfo[_stageId].isPaused = _isPaused;
    }

    function updateBoosterPercent(
        uint256[] calldata _newPercent
    ) external onlyOwner {
        purchaseBoosterPercent = _newPercent;
        emit BoosterPercentUpdated(_newPercent);
    }

    function updateBoosterInUSD(
        uint256[] calldata _newInUSD
    ) external onlyOwner {
        purchaseBoosterInUSD = _newInUSD;
        emit BoosterInUSDUpdated(_newInUSD);
    }

    function getBoosterPercent() external view returns (uint256[] memory) {
        return purchaseBoosterPercent;
    }

    function getBoosterInUSD() external view returns (uint256[] memory) {
        return purchaseBoosterInUSD;
    }

    function referrerClaim() external {
        ReferralInfo storage referrer = referralInfo[msg.sender];
        require(referralsCount[msg.sender] > 0, "MONKY:: Not Referred");

        uint256 nativeAmount = referrer.nativeAmount;
        uint256 usdcAmount = referrer.usdcAmount;
        uint256 usdtAmount = referrer.usdtAmount;

        if (nativeAmount > 0) {
            referrer.nativeAmount = 0;
            payable(msg.sender).transfer(nativeAmount);
        }

        if (usdcAmount > 0) {
            referrer.usdcAmount = 0;
            IERC20Extended(USDC_COIN_ADDRESS).safeTransfer(msg.sender, usdcAmount);
        }

        if (usdtAmount > 0) {
            referrer.usdtAmount = 0;
            IERC20Extended(USDT_COIN_ADDRESS).safeTransfer(msg.sender, usdtAmount);
        }
    }

    function updateOperator(
        address _operator,
        bool _status
    ) external onlyOwner {
        operators[_operator] = _status;
        emit OperatorUpdated(_operator, _status);
    }

    function updatePOOL(address _wnative_stable_pool) public onlyOwner {
        require(
            _wnative_stable_pool != address(0),
            "MONKY:: Invalid zero address"
        );
        WNATIVE_STABLE_POOL = _wnative_stable_pool;
    }

    function withdrawFunds() external onlyOwner {
        payable(TREASURY_ADDRESS).transfer(address(this).balance);
    }

    function withdrawStabeFunds() external onlyOwner {
        uint256 usdcBalance = IERC20Extended(USDC_COIN_ADDRESS).balanceOf(
            address(this)
        );
        IERC20Extended(USDC_COIN_ADDRESS).safeTransfer(TREASURY_ADDRESS, usdcBalance);
        uint256 usdtBalance = IERC20Extended(USDT_COIN_ADDRESS).balanceOf(
            address(this)
        );
        IERC20Extended(USDT_COIN_ADDRESS).safeTransfer(TREASURY_ADDRESS, usdtBalance);
    }

    function setReferralCommissionRate(
        uint16 _referralCommissionRate
    ) public onlyOwner {
        require(
            _referralCommissionRate <= MAXIMUM_REFERRAL_COMMISSION_RATE,
            "MONKY: Invalid Referral Commission Rate "
        );
        referralCommissionRate = _referralCommissionRate;
    }

    event BoosterPercentUpdated(uint256[] newValues);
    event BoosterInUSDUpdated(uint256[] newValues);
    event OperatorUpdated(address indexed operator, bool indexed status);
    event ReferralCommissionPaid(
        address indexed user,
        address indexed referrer,
        uint256 commissionAmount
    );
    event TokenBuy(address indexed user, uint256 stageId, uint256 value);
    event TokenBuyWithStable(
        address indexed user,
        uint256 stageId,
        address stableAddress,
        uint256 value
    );
    event TokenClaim(address user, uint256 tokens);

    event ClaimStarted(uint256 timestamp);
    event ClaimStartUpdated(
        uint256 prevValue,
        uint256 newValue,
        uint256 timestamp
    );
    event TokensClaimed(
        address indexed user,
        uint256 amount,
        uint256 timestamp
    );
}
