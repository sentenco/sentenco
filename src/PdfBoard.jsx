import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { mountPdfBoard } from "./pdfBoard";
import { PDF_BOARD_CSS } from "./pdfBoardCss";

// The Sentenco player, opened by Board on the Teacher's Desk: lessons, PDFs and a whiteboard as tabs.
// The Trial class (I-Fal lessons, time and feedback) is only for the site owner.
// Lessons open through their normal pages, so each one still checks the teacher's plan.
export default function PdfBoard() {
  const box = useRef(null);
  const navigate = useNavigate();
  const { planReady, planInfo } = useAuth();
  const trial = planInfo.source === "owner";
  useEffect(() => {
    if (!planReady) return undefined; // who is signed in decides what the start page shows
    const was = document.title;
    document.title = "Sentenco Player";
    const unmount = mountPdfBoard(box.current, { onHome: () => navigate("/library"), trial });
    return () => { document.title = was; unmount(); };
  }, [navigate, planReady, trial]);
  return (
    <>
      <style>{PDF_BOARD_CSS}</style>
      <div className="pb" ref={box} />
    </>
  );
}
