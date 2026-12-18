# Add examples and guidance

Give readers a working example and explain constraints that aren't visible in the selectors.
Start with the button from [Document a component](/guide/write/authoring).

## Add remarks and a labeled example

Put these blocks inside its existing doc comment:

<<< ../../../../examples/documentation/guide-write-examples-and-remarks/add-remarks-and-a-labeled-example.css{css}

The accessibility guidance is public. The todo stays private by default. The docs label lets you
select this example for publication without showing every test fixture.

## Select examples for publication

Add render settings to your project's config:

<<< ../../../../examples/documentation/guide-write-examples-and-remarks/select-examples-for-publication.json{json}

The TypeDoc integration reads these settings. For a direct buildCssApi call, pass the filter as
exampleFilter. Generate your docs and check that the public guidance and Cancel example appear,
while the todo does not. Labels never bypass privacy.

For more kinds, private annotations, and mode selection, see
[prose and examples](/reference/authoring/prose-and-examples).
