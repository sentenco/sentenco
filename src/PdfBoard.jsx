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
  const { planInfo } = useAuth();
  const trial = planInfo.source === "owner";
  const player = useRef(null);
  useEffect(() => {
    const was = document.title;
    document.title = "Sentenco Player";
    player.current = mountPdfBoard(box.current, { onHome: () => navigate("/library") });
    return () => { document.title = was; player.current.unmount(); };
  }, [navigate]);
  // Who is signed in can be known a moment later. The player must not restart for that, or a refresh would lose the work.
  useEffect(() => { player.current.setTrial(trial); }, [navigate, trial]);
  return (
    <>
      <style>{PDF_BOARD_CSS}</style>
      <div className="pb" ref={box} />
    </>
  );
}
