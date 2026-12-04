import { jsPDF } from "jspdf";
import assinaturaVictor from "@/assets/assinatura-victor.png.asset.json";
import seloSuperCt from "@/assets/selo-superct.png.asset.json";
import logoRelatorio from "@/assets/logo-super-ct-relatorio.png";
import { assetUrl } from "@/lib/assetUrl";
import { carregarDataUrl } from "@/lib/documentoPdf";
import { formatarDataIso, formatarValor, mesExtensoRef } from "@/lib/mensalidade";

/** Gera e baixa o recibo de uma mensalidade paga. */
export async function gerarRecibo(r: { aluno: string; referencia: string; valor: number; pagoEm: string | null; forma: string | null }) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), M = 50;
  let y = M;
  const [logo, prof, selo] = await Promise.all([
    carregarDataUrl(logoRelatorio), carregarDataUrl(assetUrl(assinaturaVictor)), carregarDataUrl(assetUrl(seloSuperCt)),
  ]);
  if (logo) doc.addImage(logo, "PNG", M, y, 90, 50);
  doc.setFont("helvetica", "bold"); doc.setFontSize(18);
  doc.text("RECIBO", W - M, y + 22, { align: "right" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(10);
  doc.text(`Valor: ${formatarValor(r.valor)}`, W - M, y + 40, { align: "right" });
  y += 90;
  doc.setFontSize(12);
  const texto = `Recebemos referente ao aluno(a) ${r.aluno} a importância de ${formatarValor(r.valor)}, relativa à mensalidade de ${mesExtensoRef(r.referencia)}, paga em ${formatarDataIso(r.pagoEm)}${r.forma ? ` via ${r.forma}` : ""}.`;
  const linhas = doc.splitTextToSize(texto, W - 2 * M);
  doc.text(linhas, M, y); y += linhas.length * 18 + 20;
  doc.text("Para clareza, firmamos o presente recibo.", M, y); y += 30;
  doc.text(`São Sebastião do Paraíso/MG, ${new Date().toLocaleDateString("pt-BR")}.`, M, y); y += 60;
  const dir = W / 2 + 10;
  if (prof) doc.addImage(prof, "PNG", M, y, 170, 32);
  if (selo) doc.addImage(selo, "PNG", dir + 40, y - 4, 52, 32);
  y += 38;
  doc.line(M, y, M + 200, y); doc.line(dir, y, dir + 200, y); y += 13;
  doc.setFont("helvetica", "bold"); doc.setFontSize(8.5);
  doc.text("VICTOR HUGO JORGE DE SIQUEIRA", M, y); doc.text("SUPER CT RECREACAO INFANTIL", dir, y); y += 12;
  doc.setFont("helvetica", "normal"); doc.setFontSize(8);
  doc.text("CREF: 057790-G/MG", M, y); doc.text("CNPJ: 61.251.274/0001-48", dir, y); y += 12;
  doc.text("Rua Geraldo Marcolini, 1609 - São Sebastião do Paraíso/MG - WhatsApp (35) 98822-3596", M, y + 20);
  doc.save(`recibo-${r.aluno.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-")}-${r.referencia.slice(0, 7)}.pdf`);
}
