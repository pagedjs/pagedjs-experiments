// remove everything :wq

class TestScript extends Paged.Handler {
  constructor(chunker, polisher, caller) {
    super(chunker, polisher, caller);
  }
  beforeParsed(content) {
    content.replaceChildren();
    const paragraph = document.createElement("p");
    paragraph.textContent = "nothing";
    content.appendChild(paragraph);
  }
}

Paged.registerHandlers(TestScript);
