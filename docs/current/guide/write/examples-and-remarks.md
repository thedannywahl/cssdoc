# Add examples and guidance

Give readers a working example and explain constraints that aren't visible in the selectors.
Start with the button from [Document a component](/guide/write/authoring).

## Add remarks and a labeled example

Put these blocks inside its existing doc comment:

````css [add-remarks-and-a-labeled-example.css]
/**
 * @remarks a11y - Use a visible label that explains the action.
 * @remarks todo - Review the focus colors before release.
 * @example docs -
 * ```html
 * <button class="button button--quiet">Cancel</button>
 * ```
 */
````

The accessibility guidance is public. The todo stays private by default. The docs label lets you
select this example for publication without showing every test fixture.

## Select examples for publication

Add render settings to your project's config:

```json [select-examples-for-publication.json]
{
  "configVersion": 1,
  "render": {
    "exampleFilters": {
      "markdown": { "labels": ["docs"], "includeUnlabeled": false }
    }
  }
}
```

The TypeDoc integration reads these settings. For a direct buildCssApi call, pass the filter as
exampleFilter. Generate your docs and check that the public guidance and Cancel example appear,
while the todo does not. Labels never bypass privacy.

For more kinds, private annotations, and mode selection, see
[prose and examples](/reference/authoring/prose-and-examples).
