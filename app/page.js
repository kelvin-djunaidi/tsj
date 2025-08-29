"use client";
import Image from "next/image";
import { useState } from "react";
import { HiLocationMarker } from "react-icons/hi";

export default function Home() {
  const [state, setState] = useState(1);

  return (
    <div
      className={`font-sans ${
        state == 1 ? "bg-[#DBE8F5]" : "bg-white"
      } flex items-center justify-center h-screen w-screen overflow-hidden relative`}
    >
      <nav className="fixed top-[2svh] left-0 w-full lg:h-[16svh] h-[10svh] px-[2svw] z-10">
        <img
          src="/images/logo.png"
          alt="logo"
          className="lg:h-[16svh] h-[10svh] w-auto"
        />
      </nav>
      {state == 1 && (
        <img
          src="/images/bg.png"
          alt="bg"
          className="absolute inset-0 w-full h-full object-contain object-center"
        />
      )}

      {state === 1 ? (
        <button
          className="bg-black text-white text-[3svh] px-[8svw] py-[1svh] rounded-lg uppercase cursor-pointer z-20 relative"
          onClick={() => setState(2)}
        >
          Mulai
        </button>
      ) : state === 2 ? (
        <div className="z-20 relative text-center flex flex-col items-center">
          <div className="bg-[#7E96B2] tracking-wider text-white px-[4svh] py-[1svh] rounded-lg text-[3svh] mb-[8svh] w-fit">
            Instruction
          </div>

          <div className="mb-[20svh]">
            <p className="text-black text-[3.5svh] font-medium mb-[1svh]">
              untuk mulai cerita perjalanan ....
            </p>
          </div>

          <div className="mb-[4svh]">
            <p className="text-black text-[2.8svh] font-bold mb-[1svh]">
              Pilih Lokasi:
            </p>
          </div>

          <button
            onClick={() => setState(3)}
            className="text-[#979797] text-[3svh] underline cursor-pointer font-semibold"
          >
            Fort Rotterdam Makassar, Indonesia
          </button>
        </div>
      ) : state === 3 ? (
        <div className="z-20 relative text-center flex flex-col items-center">
          <div>
            <p className="text-black text-[3.5svh] font-medium mb-[1svh]">
              pilih titik berangkat
            </p>
          </div>
          <div className="w-[90svw] h-[60svh] relative">
            <img
              src="./images/map.png"
              alt="map"
              className="absolute inset-0 w-full h-full object-contain object-center"
            />
            <div className="absolute bottom-10 translate-x-[45svw] bottom-[20svh] left-[-18svh] flex items-center gap-x-[.5svh]">
              <HiLocationMarker className="text-[4.5svh] text-blue-600" />
              <button className="cursor-pointer flex flex-col items-center text-center text-[1.5svh] text-black font-bold underline leading-[2.4svh]  bg-[rgb(255,255,255,0.8)] rounded-md px-[1svh]">
                <div>Location 2:</div>
                <div className="text-[2svh]">Bastion Buton</div>
              </button>
            </div>
            <div className=" absolute bottom-10 translate-x-[45svw] bottom-[19svh] left-[6svh] flex items-center gap-x-[.5svh]">
              <HiLocationMarker className="text-[4.5svh] text-red-600" />
              <button onClick={() => window.location.href = '/pajonga'} className="cursor-pointer flex flex-col items-center text-center text-[1.5svh] text-black font-bold underline leading-[2.4svh]  bg-[rgb(255,255,255,0.8)] rounded-md px-[1svh]">
                <div>Location 1:</div>
                <div className="text-[2svh]">Hasanudin Statue</div>
              </button>
            </div>
          </div>

          <button className="text-[#979797] text-[3svh] underline font-semibold">
            Fort Rotterdam Makassar, Indonesia
          </button>
        </div>
      ) : null}
    </div>
  );
}
