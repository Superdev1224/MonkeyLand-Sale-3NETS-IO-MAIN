/* eslint-disable @next/next/no-img-element */
import React, { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Tab from "@mui/material/Tab";
import TabContext from "@mui/lab/TabContext";
import TabList from "@mui/lab/TabList";
import TabPanel from "@mui/lab/TabPanel";
import Grid from "@mui/material/Grid";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DateTimePicker } from "@mui/x-date-pickers/DateTimePicker";
import dayjs, { Dayjs } from "dayjs";
import { toast } from "react-toastify";
import usePresale from "@/hooks/usePresale";
import { CLAIM_SERBER_BASE_URL, EVM_PRESALE_ADDRESS, INITIAL_UNLOCK, PRESALE_AUTHORITY, TOKEN_DECIMAL } from "@/constants/constants";
import { config } from "../evm-config/wagmi-config";
import { PresaleAbi } from "@/idl/evm_presale_abi";
import { useAccount } from "wagmi";
import { readContract } from "@wagmi/core";
import axios from 'axios';
import { usePresaleEvm } from "@/hooks/useEvmPresale";
import { formatUnits } from "viem";


export interface CreatePresaleInfoProps {
  softcap: number;
  hardcap: number;
  minTokenPer: number;
  // maxTokenPer: number;
  stagecap: number;
  tokenPrice: number;
  // nextTokenPrice: number;
  startTime: number;
  endTime: number;
}

export default function Manage() {
  // Wallet and Router
  const { publicKey } = useWallet();
  const { address, chainId } = useAccount();
  const router = useRouter();

  // State Variables
  const [value, setValue] = useState("1");
  const [presoftcap, setPreSoftcap] = useState(1);
  const [prehardcap, setPreHardcap] = useState(1000000);
  const [preminTokenPer, setPreMinTokenPer] = useState(1);
  const [prestagecap, setPreStagecap] = useState(10000);
  const [pretokenPrice, setPreTokenPrice] = useState(20);
  const [depositTokenAmount, setDepositTokenAmount] = useState(0);
  const [evmSoldTokenAmount, setEvmSoldTokenAmount] = useState(0);
  const [prestartTime, setPreStartTime] = useState<Dayjs | null>(dayjs("2025-08-21T06:00"));
  const [preendTime, setPreEndTime] = useState<Dayjs | null>(dayjs("2025-08-21T06:00"));
  const [evm_stageNumber, setStageNumber] = useState(0);
  const [evmPricePerToken, setEvmPricePerToken] = useState(20);
  const [evmStartTime, setEvmStartTime] = useState(Math.floor(Date.now() / 1000));
  const [evmEndTime, setEvmEndTime] = useState(Math.floor(Date.now() / 1000) + 864000);

  // Hooks
  const {
    createPresale,
    nextPresale,
    updateStagePresale,
    depositToken,
    addEvmSoldTokens,
    burnUnSoldTokens,
    withdrawSol,
    withdrawUsdc,
    withdrawUsdt,
    initVesting,
    initPresale,
    stageNumber,
    startTime,
    endTime,
    presaleInfo,
  } = usePresale();

  const { ethSaleInfo, bscSaleInfo } = usePresaleEvm();

  // Utility Functions
  const changeTimeStyle = (time: number) => {
    const date = new Date(time * 1000);
    const formattedDate = date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
    const formattedTime = date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
    return `${formattedDate}, ${formattedTime}`;
  };

  const handleChange = (event: React.SyntheticEvent, newValue: string) => {
    setValue(newValue);
  };

  // Presale Actions
  const onCreatePresale = async () => {
    if (prehardcap < presoftcap) return toast.error("Invalid softcap and hardcap");
    if (!prestartTime || !preendTime) return toast.error("Invalid sale start and end time");

    const presaleInfo: CreatePresaleInfoProps = {
      softcap: presoftcap,
      hardcap: prehardcap,
      minTokenPer: preminTokenPer,
      stagecap: prestagecap,
      tokenPrice: pretokenPrice,
      // nextTokenPrice: pretokenPrice + 5,
      startTime: new Date(prestartTime.toString()).getTime() / 1000,
      endTime: new Date(preendTime.toString()).getTime() / 1000,
    };
    const tx = await createPresale(presaleInfo);
    // const tx = true;
    console.log("Solana create presale tx", tx);
    if (tx) sendPresaleData();
  };

  const onNextPresale = async () => {
    if (prehardcap < presoftcap) return toast.error("Invalid softcap and hardcap");
    if (!prestartTime || !preendTime) return toast.error("Invalid sale start and end time");

    const presaleInfo: CreatePresaleInfoProps = {
      softcap: presoftcap,
      hardcap: prehardcap,
      minTokenPer: preminTokenPer,
      stagecap: prestagecap,
      tokenPrice: pretokenPrice,
      // nextTokenPrice: pretokenPrice + 5,
      startTime: new Date(prestartTime.toString()).getTime() / 1000,
      endTime: new Date(preendTime.toString()).getTime() / 1000,
    };
    const tx = await nextPresale(presaleInfo);
    // const tx = true;
    console.log("Solana next presale tx", tx);
    if (tx) sendPresaleData();
  };

  const onExtendStage = async () => {
    if (prehardcap < presoftcap) return toast.error("Invalid softcap and hardcap");
    if (!prestartTime || !preendTime) return toast.error("Invalid sale start and end time");

    const presaleInfo: CreatePresaleInfoProps = {
      softcap: presoftcap,
      hardcap: prehardcap,
      minTokenPer: preminTokenPer,
      stagecap: prestagecap,
      tokenPrice: pretokenPrice,
      // nextTokenPrice: pretokenPrice + 5,
      startTime: new Date(prestartTime.toString()).getTime() / 1000,
      endTime: new Date(preendTime.toString()).getTime() / 1000,
    };
    await updateStagePresale(presaleInfo);
  };


  const onDepositToken = async () => await depositToken(depositTokenAmount);
  const onAddEvmTokens = async () => await addEvmSoldTokens(evmSoldTokenAmount);
  const onBurnUnSold = async () => await burnUnSoldTokens();
  const onWithdrawSol = async () => await withdrawSol();
  const onWithdrawUsdc = async () => await withdrawUsdc();
  const onWithdrawUsdt = async () => await withdrawUsdt();
  const onInitVesting = async () => await initVesting();
  const onInitPresale = async () => await initPresale();
  // Fetch EVM Stage Number
  const getStageNumber = async (): Promise<number> => {
    if (!address || chainId == undefined) return 0;
    try {
      const stageNumberData = await readContract(config, {
        abi: PresaleAbi,
        address: EVM_PRESALE_ADDRESS[chainId] as `0x${string}`,
        functionName: "stageNumber",
        args: [],
      });
      return Number(stageNumberData);
    } catch (error) {
      console.error("Error fetching stage number data", error);
      return 0;
    }
  };

  console.log('debug chainId & stage number on Sol and EVM::', chainId, stageNumber, evm_stageNumber)
  useEffect(() => {
    getStageNumber().then(setStageNumber);
  }, []);

  useEffect(() => {
    if (!publicKey) return;
    if (publicKey?.toBase58() !== PRESALE_AUTHORITY.toBase58()) {
      router.push("/"); // Redirect to home page
    }
  }, [publicKey, router]);

  // Stages Component
  const Stages = ({ i = 0 }) => {
    const isActive = i <= (chainId == null ? stageNumber : evm_stageNumber);
    return (
      <div className={`flex col-3 py-3 ps-lg-4 w-[25%] ${isActive ? "text-[#ffffff] stage-active" : "text-[#908FAA] stage"}`}>
        <div className="flex row align-items-center justify-content-center justify-content-lg-start" style={{ alignItems: "center" }}>
          <div className="col-lg-auto mb-1 mb-lg-0 ico stageNumber">
            <img alt="" src={isActive ? "/images/stage-check-on.png" : "/images/stage-check-off.png"} style={{ width: "32px" }} />
          </div>
          <div className="col-lg-auto text-center text-lg-start txt">&nbsp; Stage {i}</div>
        </div>
      </div>
    );
  };

  // Send Presale Data
  const sendPresaleData = async () => {
    const stagePresaleData = {
      stageNumber: stageNumber,
      pricePerToken: evmPricePerToken,
      startTime: evmStartTime,
      endTime: evmEndTime,
    };
    console.log('debug evm presale stage add::', stagePresaleData)
    try {
      const response = await axios.post(`${CLAIM_SERBER_BASE_URL}/api/presale`, stagePresaleData, {
        headers: { "Content-Type": "application/json" },
      });
      console.log("Success:", response.data);
    } catch (error) {
      console.error("Error:", error);
    }
  };

  console.log('debug presaleInfo::', presaleInfo, prestartTime, presaleInfo.endTime)
  return (
    <div className="flex flex-row justify-center">
      <div className="w-full max-w-[1440px] px-5 py-9 relative flex flex-col gap-12">
        <div className="container">
          <div
            className="flex row align-items-center justify-content-center mx-0 mb-4 mb-lg-5"
            style={{ justifyContent: "space-evenly" }}
          >
            <div className="flex col-lg-7 blur-navy rounded-[0.375rem] bg-[#11134cd9] stageBox">
              <div className="flex row w-full">
                <Stages i={1} />
                <Stages i={2} />
                <Stages i={3} />
                <Stages i={4} />
                <Stages i={5} />
                <Stages i={6} />
                <Stages i={7} />
                <Stages i={8} />
              </div>
            </div>
          </div>
        </div>
        <Box sx={{ width: "100%", typography: "body1" }}>
          <TabContext value={value}>
            <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
              <TabList
                onChange={handleChange}
                aria-label="lab API tabs example"
                indicatorColor="secondary"
                textColor="inherit"
              >
                <Tab
                  label="Init Vesting"
                  value="6"
                  className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm"
                />

                <Tab
                  label="Create Presale"
                  value="1"
                  className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm "
                />
                <Tab
                  label="Extend Presale"
                  value="7"
                  className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm "
                />
                <Tab
                  label="Deposit Token"
                  value="2"
                  className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm"
                />
                <Tab
                  label="Manage Token"
                  value="3"
                  className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm"
                />
                <Tab
                  label="Burn Token"
                  value="4"
                  className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm"
                />
                <Tab
                  label="Withdraw Funds"
                  value="5"
                  className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm"
                />
              </TabList>
            </Box>
            <TabPanel value="1">
              <div className="flex justify-center gap-12 lg:flex-row">
                <div
                  className="w-full h-144 sm:h-100 max-w-[700px] rounded-3xl bg-[#ffffff66] px-8 sm:px-12 py-8 flex flex-col justify-between gap-2 sm:gap-3"
                  style={{
                    backdropFilter: "blur(5px)",
                    minHeight: "270px",
                    border: "1px solid #dee2e6",
                  }}
                >
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <div
                        className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5"
                        style={{
                          cursor: stageNumber >= 1 ? "not-allowed" : "pointer",
                        }}
                      >
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            Softcap
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            value={stageNumber >= 1 ? presaleInfo.totalSoftCap : presoftcap}
                            onChange={(e) => {
                              setPreSoftcap(Number(e.target.value));
                            }}
                            disabled={stageNumber >= 1 ? true : false}
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div
                        className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5"
                        style={{
                          cursor: stageNumber >= 1 ? "not-allowed" : "pointer",
                        }}
                      >
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            Hardcap
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            value={stageNumber >= 1 ? presaleInfo.totalHardCap : prehardcap}
                            onChange={(e) => {
                              setPreHardcap(Number(e.target.value));
                            }}
                            disabled={stageNumber >= 1 ? true : false}
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div
                        className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5"
                        style={{
                          cursor: stageNumber >= 1 ? "not-allowed" : "pointer",
                        }}
                      >
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            minToken Per
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            value={
                              stageNumber >= 1
                                ? presaleInfo.minTokenBalancePerWallet
                                : preminTokenPer
                            }
                            onChange={(e) => {
                              setPreMinTokenPer(Number(e.target.value));
                            }}
                            disabled={stageNumber >= 1 ? true : false}
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div
                        className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5"
                        style={{
                          cursor: stageNumber >= 1 ? "not-allowed" : "pointer",
                        }}
                      >
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            maxTokenPer
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            value={
                              // stageNumber >= 1
                              //   ? maxTokenBalancePerWallet
                              //   : premaxTokenPer
                              6000000
                            }
                            // onChange={(e) => {
                            //   setPreMaxTokenPer(Number(e.target.value));
                            // }}
                            disabled={stageNumber >= 1 ? true : false}
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div className="flex justify-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5">
                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                          <DateTimePicker
                            label="Presale Start Time"
                            value={prestartTime}
                            onChange={(newValue) => {
                              setPreStartTime(newValue);
                              setEvmStartTime((newValue?.valueOf() as number) / 1000);
                            }}
                          />

                        </LocalizationProvider>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div className="flex justify-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5">
                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                          <DateTimePicker
                            label="Presale End Time"
                            value={preendTime}
                            onChange={(newValue) => {
                              setPreEndTime(newValue);
                              setEvmEndTime((newValue?.valueOf() as number) / 1000);
                            }}
                          />
                        </LocalizationProvider>
                      </div>
                    </Grid>
                    {/* <Grid item xs={12} md={6}>
                      <div className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5">
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            Vesting Cliff Days
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            max="999"
                            value={vestingCliff}
                            onChange={(e) => {
                              setVestingCliff(Number(e.target.value));
                            }}
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5">
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            Vesting Duration Days
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            max="999"
                            value={vestingDuration}
                            onChange={(e) => {
                              setVestingDuration(Number(e.target.value));
                            }}
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid> */}
                    <Grid item xs={12} md={6}>
                      <div className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5">
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            Stage Hardcap
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={prestagecap}
                            onChange={(e) => {
                              setPreStagecap(Number(e.target.value));
                            }}
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5">
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly", cursor: stageNumber >= 1 ? "not-allowed" : "pointer", }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            Next Token Price
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={pretokenPrice + 5}
                            // onChange={(e) => {
                            //   setPreNextTokenPrice(Number(e.target.value));
                            //   setEvmNextPricePerToken(Number(e.target.value));
                            // }}
                            disabled
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12}>
                      <div className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5">
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            Token Price
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            value={pretokenPrice}
                            onChange={(e) => {
                              setPreTokenPrice(Number(e.target.value));
                              setEvmPricePerToken(Number(e.target.value));
                            }}
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                  </Grid>
                  <Grid container spacing={2} className="flex justify-center">
                    <Grid item xs={6} md={6}>
                      <button
                        className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm w-full h-12 sale_btn"
                        onClick={() => {
                          (stageNumber >= 1 ? onNextPresale() : onCreatePresale())
                        }
                        }
                      >
                        {stageNumber >= 1 ? "Next Presale" : "Create Presale"}
                      </button>

                    </Grid>
                    {/* <Grid item xs={6} md={6}>
                      <button
                        className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm w-full h-12 sale_btn"
                        onClick={onUpdatePresale}
                      >
                        Update Presale
                      </button>
                    </Grid> */}
                  </Grid>
                </div>
              </div>
            </TabPanel>
            <TabPanel value="7">
              <div className="flex justify-center gap-12 lg:flex-row">
                <div
                  className="w-full h-144 sm:h-100 max-w-[700px] rounded-3xl bg-[#ffffff66] px-8 sm:px-12 py-8 flex flex-col justify-between gap-2 sm:gap-3"
                  style={{
                    backdropFilter: "blur(5px)",
                    minHeight: "270px",
                    border: "1px solid #dee2e6",
                  }}
                >
                  <Box> {presaleInfo.stageNumber} Stage </Box>

                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <div
                        className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5"
                        style={{
                          cursor: stageNumber >= 1 ? "not-allowed" : "pointer",
                        }}
                      >
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            Softcap
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            value={stageNumber >= 1 ? presaleInfo.totalSoftCap : presoftcap}
                            disabled
                            // onChange={(e) => {
                            //   setPreSoftcap(Number(e.target.value));
                            // }}
                            // disabled={stageNumber >= 1 ? true : false}
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div
                        className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5"
                        style={{
                          cursor: stageNumber >= 1 ? "not-allowed" : "pointer",
                        }}
                      >
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            Hardcap
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            value={stageNumber >= 1 ? presaleInfo.totalHardCap : prehardcap}
                            disabled
                            // onChange={(e) => {
                            //   setPreHardcap(Number(e.target.value));
                            // }}
                            // disabled={stageNumber >= 1 ? true : false}
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div
                        className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5"
                        style={{
                          cursor: stageNumber >= 1 ? "not-allowed" : "pointer",
                        }}
                      >
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            minToken Per
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            value={
                              stageNumber >= 1
                                ? presaleInfo.minTokenBalancePerWallet
                                : preminTokenPer
                            }
                            // onChange={(e) => {
                            //   setPreMinTokenPer(Number(e.target.value));
                            // }}
                            // disabled={stageNumber >= 1 ? true : false}
                            disabled
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div
                        className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5"
                        style={{
                          cursor: stageNumber >= 1 ? "not-allowed" : "pointer",
                        }}
                      >
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            maxTokenPer
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            value={
                              // stageNumber >= 1
                              //   ? maxTokenBalancePerWallet
                              //   : premaxTokenPer
                              6000000
                            }
                            // onChange={(e) => {
                            //   setPreMaxTokenPer(Number(e.target.value));
                            // }}
                            disabled={stageNumber >= 1 ? true : false}
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div className="flex justify-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5">
                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                          <DateTimePicker
                            label="Presale Start Time"
                            value={dayjs.unix(presaleInfo.startTime)}
                            disabled
                          // onChange={(newValue) => {
                          //   setPreStartTime(newValue);
                          //   setEvmStartTime((newValue?.valueOf() as number) / 1000);
                          // }}
                          />

                        </LocalizationProvider>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div className="flex justify-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5">
                        <LocalizationProvider dateAdapter={AdapterDayjs}>
                          <DateTimePicker
                            label="Presale End Time"
                            value={preendTime && preendTime > dayjs.unix(presaleInfo.endTime) ? preendTime : dayjs.unix(presaleInfo.endTime)}
                            onChange={(newValue) => {
                              console.log('end time::', dayjs(newValue).valueOf())
                              if(dayjs(newValue).valueOf() / 1000 < presaleInfo.endTime) {
                                toast.warning("Endtime should be previous end time" )
                              }
                              setPreEndTime(newValue);
                              setEvmEndTime((newValue?.valueOf() as number) / 1000);
                            }}
                          />
                        </LocalizationProvider>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5">
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            Stage Hardcap
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={presaleInfo.stagehardcapAmount}
                            // onChange={(e) => {
                            //   setPreStagecap(Number(e.target.value));
                            // }}
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <div className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5">
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly", cursor: stageNumber >= 1 ? "not-allowed" : "pointer", }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            Next Token Price
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            max="100"
                            value={presaleInfo.nextPricePerToken}
                            // value={pretokenPrice + 5}
                            // onChange={(e) => {
                            //   setPreNextTokenPrice(Number(e.target.value));
                            //   setEvmNextPricePerToken(Number(e.target.value));
                            // }}
                            disabled
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                    <Grid item xs={12}>
                      <div className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5">
                        <div
                          className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                          style={{ justifyContent: "space-evenly" }}
                        >
                          <span className="text-[#ffffff] text-sm">
                            Token Price
                          </span>
                        </div>
                        <div
                          className="rounded-[7px]"
                          style={{
                            border: "1px solid #0000002d",
                            marginLeft: "10px",
                            marginRight: "10px",
                          }}
                        >
                          <input
                            type="number"
                            min="0"
                            value={presaleInfo.pricePerToken}
                            // onChange={(e) => {}}
                            // value={pretokenPrice}
                            // onChange={(e) => {
                            //   setPreTokenPrice(Number(e.target.value));
                            //   setEvmPricePerToken(Number(e.target.value));
                            // }}
                            disabled
                            className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                          />
                        </div>
                      </div>
                    </Grid>
                  </Grid>
                  <Grid container spacing={2} className="flex justify-center">
                    <Grid item xs={6} md={6}>
                      <button
                        className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm w-full h-12 sale_btn"
                        // onClick={() => {
                        //   (stageNumber >= 1 ? onNextPresale() : onCreatePresale())
                        // }
                        onClick={() => { onExtendStage()}}
                      >
                        Extend Presale
                      </button>

                    </Grid>
                    {/* <Grid item xs={6} md={6}>
                      <button
                        className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm w-full h-12 sale_btn"
                        onClick={onUpdatePresale}
                      >
                        Update Presale
                      </button>
                    </Grid> */}
                  </Grid>
                </div>
              </div>
            </TabPanel>
            <TabPanel value="2">
              <div className="flex justify-center gap-12 lg:flex-row">
                <div
                  className="w-full h-96 max-w-[700px] rounded-3xl bg-[#ffffff66] px-8 sm:px-12 py-8 flex flex-col justify-between gap-2 sm:gap-3"
                  style={{
                    backdropFilter: "blur(5px)",
                    minHeight: "270px",
                    border: "1px solid #dee2e6",
                  }}
                >
                  <div className="flex flex-col items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5 w-full gap-2">
                    <div className="flex w-full">
                      Total Sold Tokens(SOL | ETH | BSC): {formatUnits(BigInt(presaleInfo.totalBuyAmount), TOKEN_DECIMAL)} | {ethSaleInfo.totalTokensSold} | {bscSaleInfo.totalTokensSold}
                    </div>
                    <div className="flex w-full">
                      Total Sold Token Amount: {parseFloat(formatUnits(BigInt(presaleInfo.totalBuyAmount), TOKEN_DECIMAL)) + ethSaleInfo.totalTokensSold + bscSaleInfo.totalTokensSold}
                    </div>
                  </div>
                  <div className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5 w-full">
                    <div
                      className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                      style={{ justifyContent: "space-evenly" }}
                    >
                      <span className="text-[#ffffff] text-sm">Token Amount</span>
                    </div>
                    <div
                      className="rounded-[7px] w-full"
                      style={{
                        border: "1px solid #0000002d",
                        marginLeft: "10px",
                        marginRight: "10px",
                      }}
                    >
                      <input
                        type="number"
                        value={depositTokenAmount}
                        onChange={(e) => {
                          setDepositTokenAmount(Number(e.target.value));
                        }}
                        className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                      />
                    </div>
                  </div>
                  <button
                    className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm h-12 sale_btn"
                    onClick={onDepositToken}
                  >
                    Deposit Token
                  </button>
                </div>
              </div>
            </TabPanel>
            <TabPanel value="3">
              <div className="flex justify-center gap-12 lg:flex-row">
                <div
                  className="w-full h-96 max-w-[700px] rounded-3xl bg-[#ffffff66] px-8 sm:px-12 py-8 flex flex-col justify-between gap-2 sm:gap-3"
                  style={{
                    backdropFilter: "blur(5px)",
                    minHeight: "270px",
                    border: "1px solid #dee2e6",
                  }}
                >
                  <div className="flex flex-col items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5 w-full gap-2">
                    <div className="flex w-full">
                      Total Sold Tokens (SOL | ETH | BSC)
                    </div>
                    <p>SOL : {formatUnits(BigInt(presaleInfo.totalBuyAmount), TOKEN_DECIMAL)}</p>
                    <p>ETH : {ethSaleInfo.totalTokensSold}</p>
                    <p>BSC : {bscSaleInfo.totalTokensSold}</p>
                    <div className="flex w-full">
                      EVM Token Amounts to Add: {ethSaleInfo.totalTokensSold + bscSaleInfo.totalTokensSold}
                    </div>
                  </div>
                  <div className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5 w-full">
                    <div
                      className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                      style={{ justifyContent: "space-evenly" }}
                    >
                      <span className="text-[#ffffff] text-sm">EVM Token Amount to Add</span>
                    </div>
                    <div
                      className="rounded-[7px] w-full"
                      style={{
                        border: "1px solid #0000002d",
                        marginLeft: "10px",
                        marginRight: "10px",
                      }}
                    >
                      <input
                        type="number"
                        value={evmSoldTokenAmount}
                        onChange={(e) => {
                          setEvmSoldTokenAmount(Number(e.target.value));
                        }}
                        className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                      />
                    </div>
                  </div>
                  <button
                    className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm h-12 sale_btn"
                    onClick={onAddEvmTokens}
                  >
                    Add EVM Sold Tokens
                  </button>
                </div>
              </div>
            </TabPanel>
            <TabPanel value="4">
              <div className="flex justify-center gap-12 lg:flex-row">
                <div
                  className="w-full h-96 max-w-[700px] rounded-3xl bg-[#ffffff66] px-8 sm:px-12 py-8 flex flex-col justify-between gap-2 sm:gap-3"
                  style={{
                    backdropFilter: "blur(5px)",
                    minHeight: "270px",
                    border: "1px solid #dee2e6",
                  }}
                >
                  <div className="flex flex-col items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5 w-full gap-2">
                    <div className="flex w-full">
                      Total Deposited Token:{presaleInfo.depositedTokenAmount}
                    </div>
                    <p>SOL : {formatUnits(BigInt(presaleInfo.totalBuyAmount), TOKEN_DECIMAL)}</p>
                    <p>ETH : {ethSaleInfo.totalTokensSold}</p>
                    <p>BSC : {bscSaleInfo.totalTokensSold}</p>
                    <div className="flex w-full">
                      Token Amounts To Burn: {presaleInfo.depositedTokenAmount - (parseFloat(formatUnits(BigInt(presaleInfo.totalBuyAmount), TOKEN_DECIMAL)) + ethSaleInfo.totalTokensSold + bscSaleInfo.totalTokensSold) * 2}
                    </div>
                  </div>
                  {/* <div className="flex flex-row items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5 w-full">
                    <div
                      className="w-48 h-10 px-4 py-3 flex flex-row items-center justify-between rounded-[7px] bg-[#472584] flex"
                      style={{ justifyContent: "space-evenly" }}
                    >
                      <span className="text-[#ffffff] text-sm">EVM Token Amount to Add</span>
                    </div>
                    <div
                      className="rounded-[7px] w-full"
                      style={{
                        border: "1px solid #0000002d",
                        marginLeft: "10px",
                        marginRight: "10px",
                      }}
                    >
                      <input
                        type="number"
                        value={evmSoldTokenAmount}
                        onChange={(e) => {
                          setEvmSoldTokenAmount(Number(e.target.value));
                        }}
                        className="w-full h-10 outline-none px-2 text-[#212529] text-xl bg-transparent"
                      />
                    </div>
                  </div> */}
                  <button
                    className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm h-12 sale_btn"
                    onClick={onBurnUnSold}
                  >
                    Burn UnSold Tokens
                  </button>
                </div>
              </div>
            </TabPanel>
            <TabPanel value="5">
              <div className="flex justify-center gap-12 lg:flex-row">
                <div
                  className="w-full h-96 max-w-[700px] rounded-3xl bg-[#ffffff66] px-8 sm:px-12 py-8 flex flex-col justify-end gap-2 sm:gap-3"
                  style={{
                    backdropFilter: "blur(5px)",
                    minHeight: "270px",
                    border: "1px solid #dee2e6",
                  }}
                >
                  <button
                    className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm h-12 sale_btn"
                    onClick={onWithdrawSol}
                  >
                    Withdraw SOL
                  </button>
                  <button
                    className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm h-12 sale_btn"
                    onClick={onWithdrawUsdc}
                  >
                    Withdraw USDC
                  </button>
                  <button
                    className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm h-12 sale_btn"
                    onClick={onWithdrawUsdt}
                  >
                    Withdraw USDT
                  </button>
                </div>
              </div>
            </TabPanel>
            <TabPanel value="6">
              <div className="flex justify-center gap-12 lg:flex-row">
                <div
                  className="w-full h-96 max-w-[700px] rounded-3xl bg-[#ffffff66] px-8 sm:px-12 py-8 flex flex-col justify-between gap-2 sm:gap-3"
                  style={{
                    backdropFilter: "blur(5px)",
                    minHeight: "270px",
                    border: "1px solid #dee2e6",
                  }}
                >
                  <div className="flex flex-col items-center bg-[#e6f1fa] justify-between rounded-[7px] px-0.5 py-0.5 w-full gap-2">
                    <div className="flex w-full">
                      Private Sale Plan
                    </div>
                    <p className="flex w-full px-4">Inital Unlock : [5, 7, 10, 12, 15, 18, 20, 20] %</p>
                    <p className="flex w-full px-4">Cliff Months : [3, 3, 3, 3, 3, 2, 2, 2] Months</p>
                    <p className="flex w-full px-4">Linear Release : [12, 12, 10, 10, 8, 8, 6, 6] Months</p>
                    <div className="flex w-full">
                      Token Amounts To Burn: {presaleInfo.depositedTokenAmount - (parseFloat(formatUnits(BigInt(presaleInfo.totalBuyAmount), TOKEN_DECIMAL)) + ethSaleInfo.totalTokensSold + bscSaleInfo.totalTokensSold) * 2}
                    </div>
                  </div>
                  <button
                    className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm h-12 sale_btn"
                    onClick={onInitVesting}
                  >
                    Init Vesting
                  </button>
                  <button
                    className="px-5 py-2 bg-[#4568dc] rounded-full text-[#eff3f6] text-sm h-12 sale_btn"
                    onClick={onInitPresale}
                  >
                    Init Presale
                  </button>
                </div>
              </div>
            </TabPanel>
          </TabContext>
        </Box>
        {/* <StatsLayout /> */}
      </div>
    </div>
  );
}
