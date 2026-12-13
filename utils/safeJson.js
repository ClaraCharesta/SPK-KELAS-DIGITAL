function safeJson(value) {
    const serialized = JSON.stringify(value);
    if (serialized === undefined) return 'null';

    return serialized.replace(/[<>&\u2028\u2029]/g, (character) => {
        const codePoint = character.charCodeAt(0).toString(16).padStart(4, '0');
        return `\\u${codePoint}`;
    });
}

module.exports = safeJson;
