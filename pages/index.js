import { useEffect, useMemo, useState } from "react";
import Head from "next/head";
import { collection, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

function getOrCreateVoterId() {
  if (typeof window === "undefined") return null;
  const key = "voterId";
  const existing = window.localStorage.getItem(key);
  if (existing) return existing;
  const fresh = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  window.localStorage.setItem(key, fresh);
  return fresh;
}

export default function Home() {
  const [fullName, setFullName] = useState("");
  const [choice, setChoice] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [votes, setVotes] = useState([]);

  const counts = useMemo(() => {
    let haa = 0;
    let maya = 0;
    for (const v of votes) {
      if (v.choice === "Haa") haa += 1;
      if (v.choice === "Maya") maya += 1;
    }
    return { haa, maya, total: votes.length };
  }, [votes]);

  useEffect(() => {
    const q = query(collection(db, "votes"), orderBy("createdAt", "desc"));
    const unsub = onSnapshot(
      q,
      (snap) => setVotes(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      () => setError("Natiijooyinka lama soo heli karo. Hubi Firebase settings-ka.")
    );
    return () => unsub();
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");

    const name = fullName.trim();
    if (!name) return setError("Fadlan geli Full name-kaaga.");
    if (!choice) return setError("Fadlan dooro Haa ama Maya.");

    const voterId = getOrCreateVoterId();
    if (!voterId) return setError("Browser-kaaga ma taageerayo kaydinta codka.");

    try {
      setSubmitting(true);
      await setDoc(
        doc(db, "votes", voterId),
        {
          fullName: name,
          choice,
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );
      setFullName("");
      setChoice("");
    } catch {
      setError("Codka lama diri karo. Hubi Firebase permissions (Firestore rules).");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <Head>
        <title>KULANKA BEESHA SHIIKHAAL</title>
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <meta name="theme-color" content="#4189dd" />
      </Head>

      <main className="page">
        <div className="card">
          <header className="hero">
            <div className="logoWrap">
              <img className="logo" src="/flag-bg.png" alt="Calanka Beesha Shiikhaal" />
            </div>
            <h1 className="title">
              KULANKA BEESHA SHIIKHAAL
              <span className="titleAccent">Cod-bixin</span>
            </h1>
          </header>

          <p className="question">maksoo qeb galaysaa kulankaan ?</p>

          <form className="form" onSubmit={onSubmit}>
            <label className="label">
              Full name
              <input
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Geli magacaaga oo buuxa"
                autoComplete="name"
              />
            </label>

            <div className="choices" role="radiogroup" aria-label="Doorasho">
              <label className={`choice choiceHaa ${choice === "Haa" ? "active" : ""}`}>
                <input
                  type="radio"
                  name="choice"
                  value="Haa"
                  checked={choice === "Haa"}
                  onChange={() => setChoice("Haa")}
                />
                Haa
              </label>
              <label className={`choice choiceMaya ${choice === "Maya" ? "active" : ""}`}>
                <input
                  type="radio"
                  name="choice"
                  value="Maya"
                  checked={choice === "Maya"}
                  onChange={() => setChoice("Maya")}
                />
                Maya
              </label>
            </div>

            {error ? <div className="error">{error}</div> : null}

            <button className="button" type="submit" disabled={submitting}>
              {submitting ? "Waa la dirayaa..." : "Gudbi codka"}
            </button>
          </form>

          <section className="results">
            <h2 className="subtitle">Natiijooyinka</h2>
            <div className="stats">
              <div className="stat statHaa">
                <div className="statLabel">Haa</div>
                <div className="statValue">{counts.haa}</div>
              </div>
              <div className="stat statMaya">
                <div className="statLabel">Maya</div>
                <div className="statValue">{counts.maya}</div>
              </div>
              <div className="stat statTotal">
                <div className="statLabel">Wadarta</div>
                <div className="statValue">{counts.total}</div>
              </div>
            </div>

            <div className="tableWrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Magaca</th>
                    <th>Doorashada</th>
                  </tr>
                </thead>
                <tbody>
                  {votes.length === 0 ? (
                    <tr>
                      <td colSpan={2} style={{ textAlign: "center", color: "#94a3b8", padding: "20px" }}>
                        Wali cod ma jiro
                      </td>
                    </tr>
                  ) : (
                    votes.map((v) => (
                      <tr key={v.id}>
                        <td>{v.fullName}</td>
                        <td className={v.choice === "Haa" ? "yes" : "no"}>{v.choice}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <p className="note">
              Qof walba wuxuu hal mar ka codeyn karaa isla telefoonka/browser-kan.
            </p>
          </section>
        </div>
      </main>
    </>
  );
}
