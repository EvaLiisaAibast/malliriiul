/* Pildipank – otsing, kategooriafilter ja lingi kopeerimine.
 *
 * Lingid arvutatakse lehe enda aadressist, seega sama leht annab GitHubis
 * ...github.io/malliriiul/pildid/... ja Raspberry Pi peal Pi enda aadressi.
 * Nii saab õpilane lingi, mis töötab ka siis, kui tema leht seisab mujal.
 */

(function () {
  const juur = new URL(".", document.baseURI);
  const juurVaartus = document.getElementById("pildi-juur");
  const kopeeriJuur = document.getElementById("kopeeri-juur");
  const otsing = document.getElementById("pildi-otsing");
  const loendur = document.getElementById("pildi-loendur");
  const tuhi = document.getElementById("pildi-tuhi");
  const kopeeriKoik = document.getElementById("kopeeri-koik");
  const kaardid = Array.from(document.querySelectorAll(".pilt"));
  const filtrid = Array.from(document.querySelectorAll(".filtreeri"));

  let valitudKategooria = "koik";

  function link(tee) {
    return new URL(tee, juur).href;
  }

  function naitaKaarte() {
    const otsingusona = (otsing.value || "").trim().toLowerCase();
    let loend = 0;

    kaardid.forEach(function (kaart) {
      const kategooria = kaart.dataset.kategooria;
      const nimi = kaart.dataset.nimi;
      const sobibKategooria = valitudKategooria === "koik" || kategooria === valitudKategooria;
      const sobibTekst =
        !otsingusona || nimi.indexOf(otsingusona) !== -1 || kategooria.indexOf(otsingusona) !== -1;
      const naitame = sobibKategooria && sobibTekst;

      kaart.hidden = !naitame;
      if (naitame) loend += 1;
    });

    loendur.textContent = loend === 1 ? "1 pilt" : loend + " pilti";
    tuhi.hidden = loend !== 0;
  }

  /* Http kaudu (näiteks Raspberry Pi aadressil http://malliriiul.local) ei ole
     leht turvaline kontekst ja clipboard API puudub. Ka siis, kui brauser
     keeldub kopeerimast, proovime vana valimise meetodit. */
  function kopeeriKäsitsi(tekst) {
    return new Promise(function (lahenda, katkesta) {
      const abi = document.createElement("textarea");
      abi.value = tekst;
      abi.setAttribute("readonly", "");
      abi.style.position = "fixed";
      abi.style.opacity = "0";
      document.body.appendChild(abi);
      abi.select();

      try {
        document.execCommand("copy") ? lahenda() : katkesta(new Error("kopeerimine ebaõnnestus"));
      } catch (viga) {
        katkesta(viga);
      } finally {
        abi.remove();
      }
    });
  }

  function kopeeri(tekst) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(tekst).catch(function () {
        return kopeeriKäsitsi(tekst);
      });
    }

    return kopeeriKäsitsi(tekst);
  }

  function teata(nupp, tekst) {
    const algne = nupp.dataset.algne || nupp.textContent;
    nupp.dataset.algne = algne;
    nupp.textContent = tekst;
    nupp.classList.add("on-kopeeritud");

    window.setTimeout(function () {
      nupp.textContent = algne;
      nupp.classList.remove("on-kopeeritud");
    }, 1500);
  }

  if (juurVaartus) {
    juurVaartus.textContent = juur.href;
  }

  function kopeeriNupp(nupp, tekst) {
    kopeeri(tekst)
      .then(function () {
        teata(nupp, "Kopeeritud ✓");
      })
      .catch(function () {
        teata(nupp, "Kopeeri käsitsi");
      });
  }

  kaardid.forEach(function (kaart) {
    const nupud = kaart.querySelectorAll(".pilt__kopeeri");

    nupud.forEach(function (nupp) {
      nupp.addEventListener("click", function () {
        const tee = nupp.dataset.tee;
        kopeeriNupp(nupp, nupp.dataset.liik === "tee" ? tee : link(tee));
      });
    });
  });

  if (kopeeriJuur) {
    kopeeriJuur.addEventListener("click", function () {
      kopeeriNupp(kopeeriJuur, juur.href);
    });
  }

  filtrid.forEach(function (nupp) {
    nupp.addEventListener("click", function () {
      valitudKategooria = nupp.dataset.filter;
      filtrid.forEach(function (teine) {
        const aktiivne = teine === nupp;
        teine.classList.toggle("on-aktiivne", aktiivne);
        teine.setAttribute("aria-pressed", aktiivne ? "true" : "false");
      });
      naitaKaarte();
    });
  });

  if (otsing) {
    otsing.addEventListener("input", naitaKaarte);
  }

  if (kopeeriKoik) {
    kopeeriKoik.addEventListener("click", function () {
      const lingid = kaardid
        .filter(function (kaart) {
          return !kaart.hidden;
        })
        .map(function (kaart) {
          return link(kaart.querySelector(".pilt__tee").textContent.trim());
        });

      if (!lingid.length) return;

      kopeeriNupp(kopeeriKoik, lingid.join("\n"));
    });
  }

  naitaKaarte();
})();
