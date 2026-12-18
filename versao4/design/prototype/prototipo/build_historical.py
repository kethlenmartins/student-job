"""Build small, read-only CDL products from preserved historical Gold CSVs."""
import argparse
import json
import sys
from pathlib import Path
from zipfile import ZipFile

PROTOTYPE = Path(__file__).resolve().parents[1]
ROOT = PROTOTYPE.parents[2]
sys.path.insert(0, str(ROOT / "versao4/agents/python"))

from student_job_agent.historical import file_sha256, summarize  # noqa: E402
from build_skill_catalog import build as build_skill_catalog


def build(zip_2025: Path, july: Path, november: Path) -> dict:
    extracted = PROTOTYPE / ".local/historical/2025/scp_03.csv"
    extracted.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(zip_2025) as archive:
        member = "Códigos Webscrapping/data/scp_03.csv"
        with archive.open(member) as source, extracted.open("wb") as target:
            while block := source.read(1024 * 1024):
                target.write(block)
    sources = [
        ("2025", "Snapshot-10 · pesquisa 2025", "2025; dias exatos não confirmados",
         "snapshot-10", "1QbtqkxG9l31Z652pU2UiIvB4gThxQB2y", extracted,
         f"{zip_2025.name}:{member}", 19293,
         "6f18a802387723f69c8431f57d2283de1c6f4ef536cebc8e637597a795fddda5"),
        ("2026-07", "Julho de 2026", "Julho de 2026", "v3-2026-07",
         "1o_VmspaQ8NHMzQFNnyp68P2670JhYcjR", july, "Drive/coleta-julho/gold/scp_03.csv", 15514,
         "c8025fbfe8eccfc12e5a155bbe640cd5b7ccd948b8230ece5c7cf2d91429476a"),
        ("2026-11", "Novembro de 2026", "Novembro de 2026", "run-2026-nova",
         "1yjcHUo6QQwZGF1bBXfnh5GuTxmVNidN3", november,
         "webscrapping/versao3/data/runs/2026-nova/analytics/scp_03.csv", 11502,
         "045d1e603c33e5c5967cb5cd216a8a6b30b8e666c44fa2abc50b7dc9c305201e"),
    ]
    studies = {}
    catalog = build_skill_catalog(zip_2025)["studies"]
    for research_id, name, period, snapshot, drive_id, path, source, expected, expected_hash in sources:
        digest = file_sha256(path)
        if digest != expected_hash:
            raise ValueError(f"{research_id}: SHA-256 mismatch: {digest}")
        with path.open("rb") as stream:
            product = summarize(stream, research_id=research_id, name=name, period=period,
                                snapshot=snapshot, drive_id=drive_id, source=source, digest=digest,
                                skill_catalog=catalog[research_id])
        actual = product["context"]["population"]
        if actual != expected:
            raise ValueError(f"{research_id}: expected {expected} rows, found {actual}")
        studies[research_id] = product
    return {"schema_version": "2", "studies": studies}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--zip-2025", type=Path, default=ROOT / "Códigos Webscrapping (10).zip")
    parser.add_argument("--july", type=Path, default=PROTOTYPE / ".local/historical/2026-07/scp_03.csv")
    parser.add_argument("--november", type=Path,
                        default=ROOT / "webscrapping/versao3/data/runs/2026-nova/analytics/scp_03.csv")
    parser.add_argument("--output", type=Path, default=PROTOTYPE / "prototipo/historical-products.json")
    parser.add_argument("--manifest", type=Path, default=PROTOTYPE / "prototipo/historical-manifest.json")
    args = parser.parse_args()
    product = build(args.zip_2025, args.july, args.november)
    args.output.write_text(json.dumps(product, ensure_ascii=False, separators=(",", ":")) + "\n")
    args.manifest.write_text(json.dumps({"schema_version": "2", "artifacts": [study["context"] for study in product["studies"].values()]},
                                        ensure_ascii=False, indent=2) + "\n")
    for research_id, study in product["studies"].items():
        print(research_id, study["context"]["population"], study["context"]["sha256"])


if __name__ == "__main__":
    main()
