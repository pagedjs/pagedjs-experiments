// this script wil put any element with the property
// `position: fill page`
// on its own page while keeping the rest of the content flowing.
//
// use:
//
// ---===---===---
//
//   .elementToFill {
//     position: fill-page;
//   }
//
// ---===---===---
//
// the pagedjs-fillpage template is created by the script to manage the layout of the fullpage layout
// this will try to fill up the page with any image coming up from the content
//
//

// how it works:
// when there is a node with the right class list to the page,
// check the remaining space. If there isn’t enough, move the elment to an arrya
//
// when you create the page, check if there is something in the array.
// if so start the page with the element (or addit to the wrapper)
//
// if there is enough space, leave it be.

const fillPageClass = "pagedjs-fill-next-page";

class fillpage extends Paged.Handler {
  constructor(chunker, polisher, caller) {
    super(chunker, polisher, caller);
    this.fillPageElements = [];
    this.pushToNextPage = [];
    this.putThatFirst = [];
    this.needPage = [];
  }

  //when creating the page, check if there is something in the array, and put it on the page if there is enough room on the page
  async onPageLayout(page, Token, layout) {
    //insert the element at the beginning of a page if it’s not used elsewhere
    if (this.putThatFirst.length > 0) {
      while (this.putThatFirst.length > 0) {
        // get the first element while removing it from the array
        const elem = this.putThatFirst.shift();
        elem.style.display = "block";
        elem.classList.remove(fillPageClass);
        //put the element on the page
        page.insertAdjacentElement("afterbegin", elem);
      }
    }
  }

  //find from the css the element you wanna have automatic filling page
  onDeclaration(declaration, dItem, dList, rule) {
    if (declaration.property == "position") {
      if (declaration.value.children.head.data.name.includes("fill-page")) {
        let sel = csstree.generate(rule.ruleNode.prelude);
        this.fillPageElements.push(sel.split(","));
      }
    }
  }

  async afterParsed(parsed) {
    // add the width and height to the image as attribute to get more data about what they are
    await addWidthHeightToImg(parsed);

    //if you want to have a ratio of the images used
    await calculateDesiredWidthPercentages(parsed.querySelectorAll(" img"));

    //find from the css the element you wanna have  fill the  page
    if (("this", this.fillPageElements)) {
      this.fillPageElements.forEach((selector) => {
        parsed.querySelectorAll(selector).forEach((el) => {
          el.classList.add(fillPageClass);
          el.style.display = "none";
        });
      });
    }
  }

  renderNode(node, sourcenode, layout) {
    // if the element is small than the remaining space, keepit where it supposed to go
    checkHeight(node);
  }

  // for column safety
  async finalizePage(pageFragment, oldpage) {
    // TODO BEFORE BRINGING BACK THE FINALIZEPAGE let’s not do that too quickly
    // this is where you put element on different block:
    // if the fillpage element are more than 80% of the height of the page, just push it to the PUSH to next page.
    // otherwise, just put it at the beginning of the next page
    // return;
    //
    // if the element is bigger than the page, just put it on a full page
    // if the page is already a filler, just keep going
    if (pageFragment.classList.contains("pagedjs_pagedjs-filler_page")) return;

    // if (this.needPage.length > 1) {
    // while (this.needPage.length > 1) {
    //   const elem = this.needPage.shift()
    //   elem.style.display = "block"
    //   let newPage = this.chunker.addPage();
    //   newPage.element.querySelector(".pagedjs_page_content").insertAdjacentElement("afterbegin", elem);
    // }
    // } else {

    // check if the page has no element that need to be laid out (ie not filled yet)
    if (!oldpage.element.querySelector(`.${fillPageClass}`)) return;

    let toPutOnThePage = oldpage.element.querySelectorAll(`.${fillPageClass}`);

    // get the total height of all the thing to push to the next page
    let totalHeight = 0;
    [...toPutOnThePage].map((e) => {
      totalHeight += Number(e.dataset.computedHeight);
    });

    if (
      totalHeight /
        oldpage.element.querySelector(".pagedjs_page_content").offsetHeight >
      0.85
    ) {
      pushItToNextFullPage(
        pageFragment,
        oldpage,
        this.chunker,
        this.putThatFirst,
      );
    } else {
      // put all the elements to the use on nextpage array
      this.putThatFirst = [...toPutOnThePage];
    }

    // sum of all the element to put on the next pages

    // otherwise push it to the next full page push it to the next page
    // }
  }

  afterRendered(pages) {
    // this is where you clean up the page and fix the height of the image / content.
    // i believe that some css should take care of this, so let’s not use that now
    return;
  }
}

Paged.registerHandlers(fillpage);

async function pushItToNextFullPage(
  pageFragment,
  oldpage,
  chunker,
  // putthatfirst
) {
  //make sure you’re not checkintg the added page
  // script to run in the async finalize page
  if (oldpage.element.classList.contains("addedpage")) {
    return console.log("dont run the page twice");
  }

  // try to put to the next page, if there is not enough room, create a new page until the element is empty

  // the spread operator to get the list of all the element to push to the next page
  let elementsList = [...pageFragment.querySelectorAll(`.${fillPageClass}`)];

  while (elementsList.length > 0) {
    let element = elementsList[0];
    const elementHeight = await getHeightOfHiddenElement(element);
    const pageHeight = window.getComputedStyle(getLastPage()).height;

    if (elementHeight < pageHeight) {
      //then let the page continue and add it add the top of the next page, and dont do anything with the rest of the array
      // putthatfirst.push(element);
      // elementsList.shift();
      // // return;
      // continue;
    }

    // if (element.querySelectorAll("img").length > 1) {
    // do something if there is more than 1 image in there
    //
    // elementsList.shift();
    // continue;
    // }

    // check if the last page has a class of
    // pagedjs_pagedjs-filler_page

    // check if the last page
    const lastpage = getLastPage();

    //if the last page contains the classsName of an added page
    if (lastpage.classList.contains("pagedjs_pagedjs-filler_page")) {
      // a page exist with a filler class
      //show the element hidden before
      element.style.display = "block";
      // elementsList[0].style.position = "unset";

      // let see how much space is left
      const remainingSpace = await getRemainingSpaceOnPage(
        lastpage.querySelector(".pagedjs_page_content"),
      );
      const elementHeight = await getHeightOfHiddenElement(element);

      // if there is enough space, put the block
      if (remainingSpace > elementHeight && !element.dataset.continuedMain) {
        lastpage
          .querySelector(".pagedjs_page_content")
          .insertAdjacentElement("beforeend", element);
      } else {
        // otherwise create a new page
        const newpage = await chunker.addPage();

        // emulate the beforepage lyout to add the page to the flow pagedjs is waiting for
        await chunker.hooks.beforePageLayout.trigger(
          newpage,
          undefined,
          undefined,
          chunker,
        );

        // tell pagedjs that a new page has been set
        chunker.emit("page", newpage);

        newpage.element.classList.add("pagedjs_pagedjs-filler_page");
        newpage.element
          .querySelector(".pagedjs_page_content")
          .insertAdjacentElement("beforeend", element);
        // create a new page and fill it up
      }

      // create a new page and fill it up
    } else if (!lastpage.classList.contains("pagedjs_pagedjs-filler_page")) {
      //prepare the elements
      element.style.display = "block";
      element.style.position = "unset";

      const newpage = await chunker.addPage();
      newpage.element.classList.add("pagedjs_pagedjs-filler_page");
      newpage.element
        .querySelector(".pagedjs_page_content")
        .insertAdjacentElement("afterbegin", element);
      // create a new page and fill it up
    } else {
      console.log("there is no new page damn");
    }

    // do the next figure
    elementsList.shift();
  }
}

async function addWidthHeightToImg(content) {
  let imagePromises = [];
  let images = content.querySelectorAll("img");
  images.forEach((image) => {
    let img = new Image();
    let resolve, reject;
    let imageLoaded = new Promise(function (r, x) {
      resolve = r;
      reject = x;
    });

    img.onload = function () {
      let height = img.naturalHeight;
      let width = img.naturalWidth;
      image.setAttribute("height", height);
      image.setAttribute("width", width);

      let ratio = width / height;
      if (ratio >= 1.7) {
        image.classList.add("landscape");
        image.parentNode.classList.add("fig-landscape");
      } else if (ratio <= 0.95) {
        image.classList.add("portrait");
        image.parentNode.classList.add("fig-portrait");
      } else if (ratio < 1.39 || ratio > 0.95) {
        image.classList.add("square");
        image.parentNode.classList.add("fig-square");
      }
      resolve();
    };
    img.onerror = function () {
      reject();
    };

    img.src = image.src;

    imagePromises.push(imageLoaded);
  });
  return Promise.all(imagePromises).catch((err) => {
    console.warn("err", err);
  });
}

// get the homothetic reduce height when reducing the width to see if the image can get in.
// with a baseline
function getHeight(originalWidth, originalHeight, reducedWidth, baseline) {
  const homotheticHeight = (reducedWidth * originalHeight) / originalWidth;
  const baselineHeight = Math.floor(homotheticHeight / baseline) * baseline;
  return Math.floor(baselineHeight);
}

function checkImageHeightRatio(imageHeight, availableSpace) {
  return imageHeight / availableSpace;
}

function resizeToBaseline(originalWidth, originalHeight, baselineGrid) {
  // Calculate the new height relative to the baseline grid
  const baselineHeight =
    Math.floor(originalHeight / baselineGrid) * baselineGrid;

  // Calculate the width reduction ratio based on the new height
  const reductionRatio = baselineHeight / originalHeight;

  // Calculate the new width proportionally
  const reducedWidth = originalWidth * reductionRatio;

  // Return the reduced dimensions as an object
  return {
    width: reducedWidth,
    height: baselineHeight,
  };
}

//check if the element is the the nessted first child of the page
function isNestedFirstChild(childElement, parentElement) {
  const firstChild = parentElement.firstElementChild;
  return firstChild === childElement;
}

// check if element is empty
function isElementEmpty(element) {
  return element.textContent.trim() === "";
}

// function to move thing to a new page
//
//
//

function getLastBlockOffsetBottom(element) {
  const children = element.children;
  let lastBlockOffsetBottom = 0;

  for (let i = children.length - 1; i >= 0; i--) {
    const child = children[i];

    // Check if the child is a block-level element (by checking it’s display)
    const display = window.getComputedStyle(child).display;
    // if (display === "block") {
    // Calculate the cumulative offset bottom
    const childOffsetBottom = child.offsetTop + child.offsetHeight;

    // Update the last block offset bottom if it's greater
    if (childOffsetBottom > lastBlockOffsetBottom) {
      lastBlockOffsetBottom = childOffsetBottom;
    }

    // Recursively check nested elements
    const nestedBlockOffsetBottom = getLastBlockOffsetBottom(child);
    if (nestedBlockOffsetBottom > lastBlockOffsetBottom) {
      lastBlockOffsetBottom = nestedBlockOffsetBottom;
    }
    // }
  }

  // return the offset bottom in px (number)
  return lastBlockOffsetBottom;
}
async function getRemainingSpaceOnPage(page, security = 40) {
  const parentHeight = parseInt(window.getComputedStyle(page).height);
  let result = parentHeight - getLastBlockOffsetBottom(page) - security;
  return result;
}

function tagFigure(content) {
  const figures = content.querySelectorAll("figure");
  figures.forEach((figure) => {
    //number of images
    figure.classList.add(`imgs-${figure.querySelectorAll("img").length}`);
    //
    // is there a title
    // TODO
    // figure.classList.add(`has-title`);
    // is there a caption

    if (
      !figure.querySelector("figcaption p") &&
      !figure.querySelector("label")
    ) {
      figure.classList.add("font");
      figure.classList.add("no-caption");
    }
    // how long is the caption
    // when the caption is less than 550, makes it one column

    let captionLength = 0;
    figure
      .querySelector("figcaption")
      ?.querySelectorAll("p, li")
      .forEach((el) => {
        captionLength = captionLength + el.textContent.length;
      });

    if (captionLength < 800 && captionLength >= 500) {
      figure.classList.add("shortcaption");
    } else if (captionLength < 500) {
      figure.classList.add("shortercaption");
    } else {
      figure.classList.add("longcaption");
    }

    // if it’s a continued element, don’t show its name
    //
    if (!figure.querySelector("h3")) return;
    if (figure.querySelector(".ctn")) return;

    // figure.insertAdjacentHTML(
    //   "afterend",
    //   `<p class="sendtolink">See ${figure
    //     .querySelector("h3").innerHTML}</p>`
    // );
  });
}

function getLastPage() {
  // create a page variable which is the one pagedjs is working on.
  // use latest page to get the latest page
  let pages = document.querySelectorAll(".pagedjs_page");
  const latestPage = pages[pages.length - 1];
  return latestPage;
}

// WIDTH
// current image width / biggest img * 100%;

// this let us find a correspondances of width for the image we get.
// really experimental

async function calculateDesiredWidthPercentages(images) {
  // Find the width of the largest image
  let largestWidth = 0;
  images.forEach((image) => {
    const width = image.width;
    if (width > largestWidth) {
      largestWidth = width;
    }
  });

  // Calculate the desired width percentage for each image and set as data attribute
  // and set the width style
  images.forEach((image) => {
    if (image.closest("figcaption")) return;
    const widthPercentage = (image.width / largestWidth) * 100;
    image.setAttribute("data-desired-width", widthPercentage);
    // image.style.maxWidth = `${Math.round(widthPercentage)}%`;

    let maxwidth;

    if (widthPercentage <= 100) {
      maxwidth = "max-100";
    }
    if (widthPercentage <= 95) {
      maxwidth = "max-90";
    }
    if (widthPercentage <= 85) {
      maxwidth = "max-80";
    }
    if (widthPercentage <= 75) {
      maxwidth = "max-70";
    }
    if (widthPercentage <= 65) {
      maxwidth = "max-60";
    }
    if (widthPercentage <= 55) {
      maxwidth = "max-50";
    }
    if (widthPercentage <= 45) {
      maxwidth = "max-40";
    }
    if (widthPercentage <= 35) {
      maxwidth = "max-30";
    }
    if (widthPercentage <= 25) {
      maxwidth = "max-20";
    }
    if (widthPercentage <= 15) {
      maxwidth = "max-10";
    }

    if (maxwidth) {
      image.classList.add(maxwidth);
    }
    if (image.parentElement.tagName == "P") {
      //dont add max-width to image that are inside paragraphs. they should stick for 100% max
      // otherwise they will get hacked by the list
      // image.style.maxWidth = `${Math.round(widthPercentage) + 20}%`;
    }
  });

  // Return the modified array of image elements
  return images;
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

async function putOnPage(element, page) {
  // check if there is enough room to put an element on that page
  let availableSpace = getRemainingSpaceOnPage(page);

  // you can’t know the right width and hwgiht of the element because it’s never been rendered.
  // option1 : set a position: absolute; top: 0, leftz. 0, check its size
  // render a clone of the element to get the height of the element
  let elHeight = await getHeightOfHiddenElement(element);

  // if there is enough room on the page
  if (availableSpace > elHeight) {
    const clone = element.cloneNode(true);
    lastpage
      .querySelector(".pagedjs_page_content")
      .insertAdjacentElement("afterbegin", clone);
    return true;
  }
}

// last set of stuff to clean up the size of the elements
function cleanupPages() {
  document.querySelectorAll(".pagedjs_pagedjs-filler_page").forEach((page) => {
    // check if the page has only one figure
    if (page.querySelectorAll("figure").length > 1) {
      // check if there is a continued element, link them together

      let addedElements = page.querySelectorAll(".continuedContent");

      addedElements.forEach((addedEl) => {
        // only do it if there is a figure before
        if (addedEl.previousElementSibling) {
          addedEl.previousElementSibling.insertAdjacentElement(
            "beforeend",
            addedEl.querySelector("img"),
          );
          addedEl.remove();
        }
      });

      let figures = page.querySelectorAll("figure");

      figures.forEach((fig) => {
        // reorder images and captions
        fig.classList.add("finishes2");
        fig.insertAdjacentElement("beforeend", fig.querySelector("figcaption"));
      });
    } else if (page.querySelectorAll("figure").length < 2) {
      // try to show everything so the cal is good
      // page.querySelector(".pagedjs_page_content").style.overflow =
      //   "visible";

      page.querySelector("figure").classList.add("finishes");

      // fix the height of elements
      //get page height,
      const pageHeight = page.querySelector(
        ".pagedjs_page_content",
      ).offsetHeight;

      const figureHeight = page.querySelector("figure").offsetHeight;

      //make image bigger if the page has more roome
      if (figureHeight > pageHeight) {
        let img = page.querySelector(" figure > img");

        let captionHeight = page.querySelector("figcaption")
          ? page.querySelector("figcaption").offsetHeight
          : 0;

        let finalHeight = Math.abs(pageHeight - captionHeight);
        img.style.height = `${finalHeight - 34}px`;
        img.style.maxWidth = "100%";
        img.style.width = "auto";
        img.style.objectFit = "contain";
        // img.style.objectPosition= "left bottom"
      } else if (figureHeight > pageHeight) {
        //reduce img.
        let img = page.querySelector("img");

        // img.style.height = `${img.offsetHeight}px`;
        let captionHeight = page.querySelector("figcaption")
          ? page.querySelector("figcaption").offsetHeight
          : 0;

        let finalHeight = Math.abs(pageHeight - captionHeight);

        img.style.height = `${finalHeight - 34}px`;
        // img.style.width = `auto`;
        img.style.margin = " 0 auto";
        img.style.display = "block";
        //check if the image is out of the page
        //reduce the image size
      }
    }

    //set all page filler as grid
    page.classList.add("page-grid");
  });
}

async function checkHeight(node, security = 40) {
  if (
    node.nodeType !== Node.ELEMENT_NODE ||
    !node.classList.contains(fillPageClass)
  ) {
    return;
  }

  const nodeHeight = await getHeightOfHiddenElement(node);

  const prevSibling = node.previousElementSibling;

  if (!prevSibling) return;

  const prevElement = prevSibling.dataset.ref
    ? document.querySelector(`[data-ref="${prevSibling.dataset.ref}"]`)
    : prevSibling;

  if (!prevElement) return;

  const page = prevElement.closest(".pagedjs_page_content");

  if (!page) return;

  const prevBottom = prevElement.getBoundingClientRect().bottom;
  //add margins to the element to make sure it will be fine
  let prevElMargins =
    parseFloat(window.getComputedStyle(prevElement).marginTop) +
    parseFloat(window.getComputedStyle(prevElement).marginBottom);
  const pageBottom = Math.ceil(
    page.getBoundingClientRect().bottom + prevElMargins,
  );

  node.dataset.computedHeight = Number(nodeHeight) + Number(prevElMargins);

  const remainingSpace = pageBottom - prevBottom - security;
  console.log(nodeHeight, remainingSpace, nodeHeight < remainingSpace);

  if (nodeHeight < remainingSpace) {
    node.style.display = "block";
    node.classList.remove(fillPageClass);
    node.classList.add("keep");
    // Force the browser to calculate the new geometry.
    node.getBoundingClientRect();
  } else {
    // node.style.display = "none";
    // console.log("tamere");
    // node.remove();
    // //keep goin, remove the thing from the flow
  }
}
