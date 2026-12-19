import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { mountPdfBoard } from "./pdfBoard";
import { PDF_BOARD_CSS } from "./pdfBoardCss";
import { trialStore } from "./trialStore";

// The Sentenco player, opened by Board on the Teacher's Desk: lessons, PDFs and a whiteboard as tabs.
// The Trial class (I-Fal lessons and feedback) is only for the site owner. Its PDFs are kept in the owner's account.
// Lessons open through their normal pages, so each one still checks the teacher's plan.
export default function PdfBoard() {
  const box = useRef(null);
  const navigate = useNavigate();
  const { planInfo, user } = useAuth();
  const owner = planInfo.source === "owner" ? user?.id : undefined;
  const player = useRef(null);
  useEffect(() => {
    const was = document.title;
    document.title = "Sentenco Player";
    player.current = mountPdfBoard(box.current, { onHome: () => navigate("/library") });
    return () => { document.title = was; player.current.unmount(); };
  }, [navigate]);
  // Who is signed in can be known a moment later. The player must not restart for that, or a refresh would lose the work.
  useEffect(() => { player.current.setTrial(owner && trialStore(owner)); }, [navigate, owner]);
  // The lists of recent PDFs and lessons belong to whoever is signed in.
  useEffect(() => { player.current.setUser(user?.id); }, [navigate, user?.id]);
  return (
    <>
      <style>{PDF_BOARD_CSS}</style>
      <div className="pb" ref={box} />
    </>
  );
}
