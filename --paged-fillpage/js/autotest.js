const fillPageClass = "pagedjs-fill-next-page";

class FillPage extends Paged.Handler {
  constructor(chunker, polisher, caller) {
    super(chunker, polisher, caller);
    this.fillPageElements = [];
    this.pushToNextPage = [];
    this.putThatFirst = [];
    this.needPage = [];
  }

  onDeclaration(declaration, dItem, dList, rule) {
    if (
      declaration.property === "position" &&
      declaration.value.children.head?.data?.name === "fill-page"
    ) {
      const selector = csstree.generate(rule.ruleNode.prelude);

      this.fillPageElements.push(selector);
    }
  }

  async afterParsed(parsed) {
    for (const selector of this.fillPageElements) {
      parsed.querySelectorAll(selector).forEach((element) => {
        element.classList.add(fillPageClass);
      });
    }
  }

  async layoutNode(node) {
    if (
      node.nodeType == node.ELEMENT_NODE &&
      node.nextElementSibling?.classList?.contains(fillPageClass)
    ) {
      let lastpage = document.querySelector(".pagedjs_page:last-of-type");
      let pageHeight = getHeightOfThePage(lastpage);
      console.log(pageHeight);

      // ca

      console.log(node.nextElementSibling, elHeight);
    }

    //
    // // lastchild of the lemetn
    // console.log(elHeight);
    //
    // // get the remaining height on the page
    // console.log(remainingSpaceOnPage(lastpage));
    //
    // if (elHeight > remainingSpaceOnPage(lastpage)) {
    //     // node.classList.add(fillPageClass);
    //     node.style.display = "none";
    //     // this.putThatFirst.push(node);
    //     console.log("ca rentre pas");
    // }
    //
    // Pagination decision goes here.
    // Measure the element against the actual page content area.
    // Decide whether to keep it or move it.
  }

  async onPageLayout(page, Token, layout) {
    console.log(layout);

    // if element is bigger than a page put it on its own page, otherwise put it at the beginning on the next page
    console.log(this.putThatFirst.length);
    if (this.putThatFirst.length > 0) {
      console.log(page);

      // page.insertAdjacentElement("afterbegin", this.putThatFirst.shift());
      // console.log("page", page);
    }
  }
}

Paged.registerHandlers(FillPage);

function getHeightOfThePage(page) {
  return page.querySelector(".pagedjs_page_content").offsetHeight;
}

//find the remaining spaced on the apge
function remainingSpaceOnPage(page) {
  return (
    getHeightOfThePage(page) -
    getDeepestLastChild(page.querySelector(".pagedjs_page_content > div"))
      .offsetHeight
  );
}

function getDeepestLastChild(element) {
  while (element.lastElementChild) {
    element = element.lastElementChild;
  }
  return element;
}

function getLastPage() {
  // create a page variable which is the one pagedjs is working on.
  // use latest page to get the latest page
  let pages = document.querySelectorAll(".pagedjs_page");
  const latestPage = pages[pages.length - 1];
  return latestPage;
}

async function getHeightOfHiddenElement(element) {
  // find a page to render on
  let pageToRenderOn = getLastPage();

  let clone = element.cloneNode(true);
  clone.style.position = "absolute";
  clone.style.top = "0";
  clone.style.left = "0";
  clone.style.display = "block";

  // insert a clone of that element
  pageToRenderOn
    .querySelector(".pagedjs_page_content")
    .insertAdjacentElement("afterbegin", clone);

  // get margin in case there are somex
  let margins = clone.style.marginTop + clone.style.marginBottom;

  let elementHeight = clone.offsetHeight + margins;
  clone.remove();
  return elementHeight;
}

async function wait(node) {}
