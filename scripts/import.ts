import dotenv from "dotenv";
import fs from "fs";
import { parse } from "csv-parse/sync";
import { createClient } from "@supabase/supabase-js";

dotenv.config({ path: ".env.local" });

const supabase = createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!
);

async function main() {
    const files = fs.readdirSync("data")
        .filter(file => file.endsWith(".csv"))
        .sort();

    for (const file of files) {
        console.log(`Reading ${file}`);

        const content = fs.readFileSync(`data/${file}`, "utf8");

        const records = parse(content, {
            columns: true,
            skip_empty_lines: true
        })as Record<string, string>[];

        for (let i = 0; i < records.length; i += 100) {
            const batch = records.slice(i, i + 100);

            const rows = batch.map((record: Record<string, string>) => ({
                ...record,
                acres: Number(record.acres),
                source_fid: Number(record.source_fid)
            }));

            const { error } = await supabase
                .from("properties")
                .upsert(rows, {
                    onConflict: "county,source_fid",
                    ignoreDuplicates: true
                });

            if (error) {
                console.error(error.message);
                return;
            }

            console.log(
                `${file}: ${Math.min(i + 100, records.length)}/${records.length} processed`
            );
        }
    }

    console.log("Import complete");
}

main().catch(console.error);
