import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { mountPdfBoard } from "./pdfBoard";
import { PDF_BOARD_CSS } from "./pdfBoardCss";

// The Sentenco player, opened by Board on the Teacher's Desk: lessons and PDFs as tabs, next to a whiteboard.
// Lessons open through their normal pages, so each one still checks the teacher's plan.
export default function PdfBoard() {
  const box = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    const was = document.title;
    document.title = "Sentenco Player";
    const unmount = mountPdfBoard(box.current, { onHome: () => navigate("/library") });
    return () => { document.title = was; unmount(); };
  }, [navigate]);
  return (
    <>
      <style>{PDF_BOARD_CSS}</style>
      <div className="pb" ref={box} />
    </>
  );
}
