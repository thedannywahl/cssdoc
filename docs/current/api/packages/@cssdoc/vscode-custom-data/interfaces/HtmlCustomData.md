# Interface: HtmlCustomData

Defined in: [generators/vscode-custom-data/src/index.ts:47](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/vscode-custom-data/src/index.ts#L47)

The `html.customData` document shape (only the `class` global attribute is populated).

## Properties

### globalAttributes

```ts
globalAttributes: object[];
```

Defined in: [generators/vscode-custom-data/src/index.ts:51](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/vscode-custom-data/src/index.ts#L51)

Global attributes offered by this data set.

#### description?

```ts
description?: string;
```

Attribute description, when supplied.

#### name

```ts
name: string;
```

Attribute name.

#### values

```ts
values: HtmlAttributeValue[];
```

Suggested attribute values.

***

### version

```ts
version: 1.1;
```

Defined in: [generators/vscode-custom-data/src/index.ts:49](https://github.com/thedannywahl/cssdoc/blob/1.0.0-beta.1/generators/vscode-custom-data/src/index.ts#L49)

VS Code custom-data format version.
