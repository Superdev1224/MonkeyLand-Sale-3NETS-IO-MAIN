import React, { useState, useEffect, useContext, useCallback } from "react";
import countStyles from "./countdown.module.css";

function CountdownCustom({ startTime, endTime, stageNumber }) {
  const [timeLeft, setTimeLeft] = useState({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
  });
  const [timerHeader, setTimerHeader] = useState("");
  
  const calculateTimeLeft = useCallback(() => {
    const utcNow = Date.now();
    var days = 0;
    var hours = 0;
    var minutes = 0;
    var seconds = 0;
    let difference = 0;
    
    if (utcNow < parseFloat(startTime) * 1000) {
      difference = startTime * 1000 - utcNow;
      days = Math.floor(difference / (1000 * 60 * 60 * 24));
      hours = Math.floor(
        (difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      seconds = Math.floor((difference % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds });
      setTimerHeader("MKYL seed round will start in :");
    } else if (utcNow < parseFloat(endTime) * 1000) {
      difference = endTime * 1000 - utcNow;
      days = Math.floor(difference / (1000 * 60 * 60 * 24));
      hours = Math.floor(
        (difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)
      );
      minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
      seconds = Math.floor((difference % (1000 * 60)) / 1000);
      setTimeLeft({ days, hours, minutes, seconds });
      setTimerHeader("Hurry up, MKYL seed round will end in :");
    } else {
      setTimerHeader(`Stage ${stageNumber} sale was ended`);
    }
  }, [startTime, endTime, stageNumber]);

  useEffect(() => {
    calculateTimeLeft();
    const interval = setInterval(() => calculateTimeLeft(), 1000);
    return () => clearInterval(interval);
  }, [calculateTimeLeft]);
  // Uncomment .padStart(2, "0") to add a leading zero to a single digit,
  // so for example it would show "06" instead of "6"
  const formattedDays = timeLeft.days.toString().padStart(2, "0");
  const formattedHours = timeLeft.hours.toString().padStart(2, "0");
  const formattedMinutes = timeLeft.minutes.toString().padStart(2, "0");
  const formattedSeconds = timeLeft.seconds.toString().padStart(2, "0");

  return (
    <>
      <div className="countdown">
        <div className="cd-box">
          <span className="num">{formattedDays}</span>
          <span className="lab">DAYS</span>
        </div>
        <div className="cd-box">
          <span className="num">{formattedHours}</span>
          <span className="lab">HRS</span>
        </div>
        <div className="cd-box">
          <span className="num">{formattedMinutes}</span>
          <span className="lab">MIN</span>
        </div>
        <div className="cd-box">
          <span className="num">{formattedSeconds}</span>
          <span className="lab">SEC</span>
        </div>
      </div>
    </>
  );
}

export default CountdownCustom;
