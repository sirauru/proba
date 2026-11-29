type JsonLdProps = {
    data: Record<string, unknown>;
};

/*
 * DOCU: Renders structured data as safely escaped JSON-LD.
 * @param {Record<string, unknown>} data - schema.org object
 */
export default function JsonLd({ data }: JsonLdProps) {
    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
                __html: JSON.stringify(data).replace(/</g, "\\u003c"),
            }}
        />
    );
}