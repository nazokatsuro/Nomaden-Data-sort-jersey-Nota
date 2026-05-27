import React from "react";

interface NomadenLogoProps {
  className?: string;
}

export function NomadenLogo({ className = "w-8 h-8" }: NomadenLogoProps) {
  return (
    <svg 
      viewBox="0 0 100 100" 
      fill="currentColor" 
      className={className}
    >
      {/* Left Stem */}
      <polygon points="30,5 42,5 22,95 10,95" />
      
      {/* Right Stem */}
      <polygon points="78,5 90,5 70,95 58,95" />
      
      {/* Upper-right Diagonal */}
      <polygon points="39,19 56.5,36.5 52.5,54.5 35,37" />
      
      {/* Lower-left Diagonal */}
      <polygon points="61,81 43.5,63.5 47.5,45.5 65,63" />
      
      {/* Middle Horizontal Bar */}
      <polygon points="33,46 69,46 67,54 31,54" />
    </svg>
  );
}
