const leftClick = document.getElementById("left");
const rightClick = document.getElementById("right");
const trendingMovie = document.getElementById("trendingMovie");
const movieGrid = document.getElementById("moviesGrid");

let scrollAmount = 0;


function displayMovies(movies, container) {
    container.innerHTML = "";
    console.log("First movie:", movies[0]);
console.log("Poster:", movies[0].poster);
    movies.forEach(movie => {
        
        
        const card = document.createElement("div");
        card.classList.add("movie-card");

        const imageContainer = document.createElement("div");
        imageContainer.classList.add("image-container");

        const image = document.createElement("img");
        image.src = movie.poster || "images/no-poster.png";
        image.alt = movie.title || "Movie poster";

        imageContainer.append(image);

        const title = document.createElement("h2");
        title.textContent = movie.title || "Unknown Movie";

        const rating = document.createElement("p");
        rating.textContent = movie.user_rating
            ? `⭐ ${movie.user_rating}`
            : "Rating unavailable";

        const getMoreDetailsBtn = document.createElement("button");
        getMoreDetailsBtn.classList.add("get-details");
        getMoreDetailsBtn.textContent = "Get More Details";

        card.append(imageContainer, title, rating, getMoreDetailsBtn);
        container.append(card);

        getMoreDetailsBtn.addEventListener("click", () => {
            showMovieDetails(movie);
        });
    });

    const movieCard = container.querySelector(".movie-card");

    if (movieCard) {
        const cardWidth = movieCard.offsetWidth;
        const gap = parseInt(getComputedStyle(container).gap) || 0;
        scrollAmount = cardWidth + gap;
    }
}


leftClick.addEventListener('click', () =>{
    updateArrows(trendingMovie,leftClick,rightClick)
    trendingMovie.scrollBy({
        left: -scrollAmount,
        behavior: "smooth"
    });
});

rightClick.addEventListener('click', () =>{
    updateArrows(trendingMovie,leftClick,rightClick)
    trendingMovie.scrollBy({
        left: scrollAmount,
        behavior: "smooth"
    });
});

trendingMovie.addEventListener("scroll", () => {
    updateArrows(trendingMovie, leftClick, rightClick);
});

function updateArrows(container,leftArrow,rightArrow) {

    if (container.scrollLeft <= 1) {
        leftArrow.classList.add("arrow-hidden");
    } else {
        leftArrow.classList.remove("arrow-hidden");
    }

    if (
        container.scrollLeft + container.clientWidth >=
        container.scrollWidth - 1
    ) {
        rightArrow.classList.add("arrow-hidden");
    } else {
        rightArrow.classList.remove("arrow-hidden");
    }
}


let url = `https://api.watchmode.com/v1/list-titles/?types=movie`;

const trendingMovieCatch = localStorage.getItem("trendingMovie");




const CACHE_TIME = 30 * 24 * 60 * 60 * 1000;

// Common API function

async function fetchMovies(url) {
    const watchmodeUrl = new URL(url);

    const path = watchmodeUrl.pathname;
    const params = new URLSearchParams(watchmodeUrl.search);

    // API key browser se remove
    params.delete("apiKey");

    const proxyUrl =
        `/api/watchmode?path=${encodeURIComponent(path)}&${params.toString()}`;

    const response = await fetch(proxyUrl);

    if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
    }

    return response.json();
}


async function getMovieDetails(movie) {
    const cacheKey = `movieDetails_${movie.id}`;

    const cached = localStorage.getItem(cacheKey);

    if (cached) {
        const data = JSON.parse(cached);

        if (Date.now() - data.time < CACHE_TIME) {
            return data.movie;
        }
    }

    const detailUrl =
        `https://api.watchmode.com/v1/title/${movie.id}/details/`;

    try {
        const details = await fetchMovies(detailUrl);

        const fullMovie = { ...movie, ...details };

        localStorage.setItem(cacheKey, JSON.stringify({
            movie: fullMovie,
            time: Date.now()
        }));

        return fullMovie;

    } catch (error) {
        console.log("Details error:", movie.title, error);
        return movie;
    }
}

// Common cache function
async function loadMovies(cacheKey, url, container, start = 0) {

    const cachedData = localStorage.getItem(cacheKey);

    if (cachedData) {
        const data = JSON.parse(cachedData);

        if (Date.now() - data.time < CACHE_TIME) {
            console.log(`${cacheKey}: Cache se data`);
            displayMovies(data.movies, container);
            return;
        }
    }

    console.log(`${cacheKey}: API se data`);

    try {
        const data = await fetchMovies(url);

        const movies = data.titles.slice(start, start + 10);

        // NEW: Fetch details and posters
        const detailedMovies = await Promise.all(
            movies.map(movie => getMovieDetails(movie))
        );

        const cacheData = {
            movies: detailedMovies,
            time: Date.now()
        };

        localStorage.setItem(cacheKey, JSON.stringify(cacheData));

        displayMovies(detailedMovies, container);

    } catch (error) {
        console.log(`${cacheKey} error:`, error);
    }
}

// Trending movies
 url =
    `https://api.watchmode.com/v1/list-titles/?types=movie`;

loadMovies("trendingMovie_v3", url, trendingMovie, 0);

// Latest movies
const latestUrl =
    `https://api.watchmode.com/v1/list-titles/?types=movie&release_date_start=20260101&release_date_end=20261218&sort_by=release_date_desc`;

loadMovies(
    "latestMovie_v3",
    latestUrl,
    movieGrid,
    10
);


// search movie ka section
const searchBtn = document.getElementById("searchBtn");
const searchInput = document.getElementById("searchInput");
const searchMovie = document.getElementById("searchMovie");
const searchResults = document.getElementById("searchResults");


async function searchMovies() {
    const searchValue = searchInput.value.trim();

    if (searchValue === "") return;

    const cacheKey = `search_v3_${searchValue.toLowerCase()}`;

    const cachedSearch = localStorage.getItem(cacheKey);

    if (cachedSearch) {
        const cacheData = JSON.parse(cachedSearch);

        if (Date.now() - cacheData.time < CACHE_TIME) {
            console.log("Search cache se data aa raha hai");

            searchMovie.innerHTML = "";
            searchResults.style.display = "block";

            displayMovies(cacheData.movies, searchMovie);

            searchInput.value = "";
            return;
        }
    }

    const searchUrl =
        `https://api.watchmode.com/v1/search/?search_field=name&search_value=${encodeURIComponent(searchValue)}&types=movie`;

    try {
        const data = await fetchMovies(searchUrl);

        const movies = data.title_results.slice(0, 10);

        const detailedMovies = await Promise.all(
    movies.map(movie => getMovieDetails(movie))
);

        const cacheData = {
            movies: detailedMovies,
            time: Date.now()
        };

        localStorage.setItem(cacheKey, JSON.stringify(cacheData));

        searchMovie.innerHTML = "";
        searchResults.style.display = "block";

        displayMovies(detailedMovies, searchMovie);

        searchInput.value = "";

    } catch (error) {
        console.log("Search error:", error);
    }
}





searchBtn.addEventListener("click", searchMovies);

searchInput.addEventListener("keydown", (event) => {

    if (event.key === "Enter") {
        searchMovies();
    }

});


// search arrow key
const searchLeftClick = document.getElementById("searchLeft");
const searchRightClick = document.getElementById("searchRight");

searchLeftClick.addEventListener('click',() => {
    searchMovie.scrollBy({
        left: -scrollAmount,
        behavior: "smooth"
     });
});
searchRightClick.addEventListener('click',() => {
    searchMovie.scrollBy({
        left: scrollAmount,
        behavior: "smooth"
     });
});

searchMovie.addEventListener("scroll", () => {
    updateArrows(searchMovie, searchLeftClick, searchRightClick);
});

// latest arrow key
const latestLeftClick = document.getElementById("latestLeft");
const latestRightClick = document.getElementById("latestRight");

latestLeftClick.addEventListener('click',() => {
    movieGrid.scrollBy({
        left: -scrollAmount,
        behavior: "smooth"
     });
});
latestRightClick.addEventListener('click',() => {
    movieGrid.scrollBy({
        left: scrollAmount,
        behavior: "smooth"
     });
});

movieGrid.addEventListener("scroll", () => {
    updateArrows(movieGrid, latestLeftClick, latestRightClick);
});

// show one movie in details 
const movieDetailContainer = document.querySelector(".movie-detail-container")
const movieDetailOverlay = document.getElementById("movieDetailOverlay");
const movieDetailContent = document.getElementById("movieDetailContent");
const closeDetail = document.getElementById("closeDetail");

// show movie details function

async function showMovieDetails(movie) {

    
    const cachedKey = `movieDetails_${movie.id}`;
    const cachedDetails = localStorage.getItem(cachedKey);

    if (cachedDetails) {
        const cacheData = JSON.parse(cachedDetails);

        if (Date.now() - cacheData.time < CACHE_TIME) {
            displayMovieDetails(cacheData.movie);
            return;
        }
    }

    try {
        const detailUrl =
            `https://api.watchmode.com/v1/title/${movie.id}/details/`;

        const data = await fetchMovies(detailUrl);

        const cacheData = {
            movie: data,
            time: Date.now()
        };

        localStorage.setItem(
            cachedKey,
            JSON.stringify(cacheData)
        );

        displayMovieDetails(data);

    } catch (error) {
        console.log("Movie details error:", error);
    }
}





function displayMovieDetails(movie){
    movieDetailContent.innerHTML = "";

    const details = document.createElement("div");
    details.className = "details";
    const image = document.createElement("div");
    image.className = "image";
    const poster = document.createElement("img");
    poster.src = movie.poster;
    poster.alt = "Image title";
    image.appendChild(poster);
    
    const description = document.createElement("div");
    description.className = "description";
    const name = document.createElement("h3");

    name.textContent = movie.title;
    const releaseDate = document.createElement("p");
    releaseDate.textContent = `Release Date :-  ${movie.release_date} `;
    const userRating = document.createElement("p");
    userRating.textContent = `Movie rating :-  ⭐ ${movie.user_rating}`;
    const runtime = document.createElement("p");
    runtime.textContent = `Duration :-  ${movie.runtime_minutes} Minutes`;
    const typeOfAudience = document.createElement("p");
    typeOfAudience.innerText = `Audience :-  ${movie.will_you_like_this}`;
    const location = document.createElement("div");
    location.className = "location";

    const trailer = document.createElement("div");
    trailer.className = "movie-link";

    const trailerLink = document.createElement("a");
    if (movie.trailer) {

        trailerLink.textContent = "Trailer";
        trailerLink.href = movie.trailer;
        trailerLink.target = "_blank";
    } else {
        trailerLink.textContent = "Trailer not available";
    }

trailer.append(trailerLink);
    const streaming = document.createElement("div");
    streaming.className = "movie-link";
    const streamingLink = document.createElement("a");
    if (movie.network_names?.length > 0) {
        streamingLink.textContent = movie.network_names.join(", ");
    } else {
        streamingLink.textContent = "Streaming info not available";
    }
    streaming.append(streamingLink);
    location.append(trailer,streaming);

    description.append(
        name,releaseDate,userRating,runtime,typeOfAudience,location
    );

    details.append(image,description);
    movieDetailContent.appendChild(details);
    movieDetailOverlay.style.display = "flex";  
};
closeDetail.addEventListener('click', () => {
    movieDetailOverlay.style.display = "none";   
})

// filter selection feature

const yearFilter = document.getElementById("yearFilter");
const sortFilter = document.getElementById("sortFilter");
const genreFilter = document.getElementById("genreFilter");

let filterRequestId = 0;

yearFilter.addEventListener("change", applyFilter);
sortFilter.addEventListener("change", applyFilter);
genreFilter.addEventListener("change", applyFilter);

async function applyFilter() {

    const params = new URLSearchParams();

    params.append("apiKey", API_KEY);
    params.append("types", "movie");
    params.append("limit", "20");

    // Year filter
    if (yearFilter.value) {
        params.append(
            "release_date_start",
            `${yearFilter.value}-01-01`
        );

        params.append(
            "release_date_end",
            `${yearFilter.value}-12-31`
        );
    }

    // Genre filter
    if (genreFilter.value) {
        params.append("genres", genreFilter.value);
    }

    // Sorting
    switch (sortFilter.value) {

        case "popular":
            params.append("sort_by", "popularity_desc");
            break;

        case "rated":
            params.append("user_rating_low", "7");
            params.append("sort_by", "popularity_desc");
            break;

        case "latest":
            params.append("sort_by", "release_date_desc");
            break;

        case "az":
            params.append("sort_by", "title_asc");
            break;

        case "za":
            params.append("sort_by", "title_desc");
            break;

        default:
            params.append("sort_by", "relevance_desc");
    }

    const cacheKey = `filter_v2_${params.toString()}`;

    // Prevent older requests from overwriting newer results
    const currentRequest = ++filterRequestId;

    try {

        const cachedData = localStorage.getItem(cacheKey);

        if (cachedData) {

            const data = JSON.parse(cachedData);

            if (Date.now() - data.time < CACHE_TIME) {

                if (currentRequest === filterRequestId) {
                    console.log("Filter cache se data aa raha hai");

                    displayMovies(data.movies, movieGrid);
                }

                return;
            }
        }

        console.log("Filter API se data aa raha hai");

        const filterUrl =
            `https://api.watchmode.com/v1/list-titles/?${params.toString()}`;

        const data = await fetchMovies(filterUrl);

const movies = data.titles;

const detailedMovies = await Promise.all(
    movies.map(movie => getMovieDetails(movie))
);

        const cacheData = {
            movies: detailedMovies,
            time: Date.now()
        };

        localStorage.setItem(
            cacheKey,
            JSON.stringify(cacheData)
        );

        if (currentRequest === filterRequestId) {
            displayMovies(detailedMovies, movieGrid);
        }

    } catch (error) {

        console.log("Filter error:", error);

    }
}
