async function getCharacterUsingBirthDay(month, day) {
    const proxyUrl = `https://corsproxy.io/?https://www.animecharactersdatabase.com/birthdays.php?theday=${day}&themonth=${month}`
    const response = await fetch(proxyUrl);
    const html = await response.text();

    // Parse HTML
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Get the All Cards
    const cards = doc.querySelectorAll('.birthday-card');
    if (!cards) {
        console.warn('No character found for this date');
        return null;
    }

    let characters = []

    cards.forEach(card =>{
      // Get favorites count
      const favText = card.textContent.match(/❤️\s*(\d+)\s*favorites/);
      const favorites = favText ? parseInt(favText[1]) : 0;

      // Get character name - find the div after wish-area
      const wishArea = card.querySelector('.wish-area');
      let name
      if (wishArea && wishArea.nextElementSibling) {
          name = wishArea.nextElementSibling.textContent.trim();
      }

      characters.push({
        name,
        favorites
      })

    })
    return characters
}

async function getCharacterInfo(name) {
  const url =  `https://api.jikan.moe/v4/characters?q="${name}"`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Response status: ${response.status}`);
    }
    const result = await response.json();
    return result.data
  } catch (error) {
    console.error(error.message);
    return null
}
}

function toggleDetails(){
  const $placeholder_div = $("#placeholder_div")
  const $details_div = $("#details_div")

  if($details_div.hasClass("d-none")){
    $placeholder_div.addClass("d-none")
    $details_div.removeClass("d-none")
  }else{
    $placeholder_div.removeClass("d-none")
    $details_div.addClass("d-none")
  }
}

function getTodayDate(){
  const today = new Date()
  const month = today.toLocaleString('default', { month: 'long' });
  const day = today.getDate();
  return {month, day}
}

async function getCharacter(month, day) {
    const characters = await getCharacterUsingBirthDay(month, day)
    characters.sort((a,b) => b.favorites - a.favorites)
    if(!characters.length) return

    let characterInfo = []
    for(const character of characters){
      characterInfo = await getCharacterInfo(character.name)
      if(characterInfo.length &&(characterInfo[0].name === character.name)) break
    }

    return characterInfo[0]
}

function displayingInfo(character){
  $("#character_img").attr("src", character.images.webp.image_url)
  $("#favoredBy").text(character.favorites)
  $("#fullName").text(character.name)
  $("#mal_link").attr("href", character.url)
  $("#kanjiName").text(character.name_kanji)

  let nicknames_text = ""
  if(character["nicknames"].length > 0){
    for (let i = 0; i < character["nicknames"].length; i++) {
      nicknames_text += character["nicknames"][i]

      if(i < character["nicknames"].length - 1) nicknames_text += ", "
    }
  }else{
    nicknames_text = "-"
  }
  $("#nicknames").text(nicknames_text)

  const about_html = character.about.replaceAll("\n", "<br>");
  $("#about").html(about_html);
}

$(document).ready(async ()=>{
  const window_width = window.innerWidth
  const $title = $("#title")
  const $links_btn_top = $("#links_btn_top")
  const $links_btn_bottom = $("#links_btn_bottom")

  const btn_html = `
    <a class="btn" href="https://github.com/Teyooooo" target="_blank"><svg
                    xmlns="http://www.w3.org/2000/svg" width="35" height="35" viewBox="0 0 24 24" fill="none"
                    stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"
                    class="lucide lucide-github-icon lucide-github">
                    <path
                        d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
                    <path d="M9 18c-4.51 2-5-2-7-2" />
                </svg></a>
      <button class="btn" id="toggle_theme_btn"><i class="bi bi-moon-fill"
              style="font-size: 30px;"></i></button>
  `

  // console.log("Window width:", window_width);

  if(window_width < 768){
    if(!$title.hasClass("justify-content-start")) return

    $title.removeClass("justify-content-start").addClass("justify-content-center").find("span").addClass("text-center")
    $links_btn_bottom.html(btn_html)
  }else{
    $links_btn_top.html(btn_html)
  }

  $("#toggle_theme_btn").on("click", () => {
  const current_theme = $("html").attr("data-bs-theme");
  $("html").attr("data-bs-theme", current_theme === "dark" ? "light" : "dark");
  $("#toggle_theme_btn").html(
    current_theme === "dark"
      ? `<i class="bi bi-sun-fill"  style="font-size: 30px;"></i>`
      : `<i class="bi bi-moon-fill" style="font-size: 30px;"></i>`
  );
});

  const {month, day} = getTodayDate()
  const character = await getCharacter(month, day)
  // console.log({character})
  displayingInfo(character)
  toggleDetails()
})

$("#bday_day").on("input", function(){
    if(Number($(this).val()) < 1) $(this).val("")
    if(Number($(this).val()) > 31) $(this).val(31)
})

$("#search_btn").on("click", async () => {
    toggleDetails()
    $("#info").html("")

    const month = $("#bday_month").val();
    const day = $("#bday_day").val();

    if (!day || !month) return;

    // console.log({ month }, { day });

    const character = await getCharacter(month, day)
    // console.log({character})
    displayingInfo(character)
    toggleDetails()
});