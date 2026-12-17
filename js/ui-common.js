$(function () {
  $('#header .sns').on('click', () => {
    $('#header .sns-wrap').toggleClass('active');
  });

  $('#header .lang').on('click', () => {
    $('#header .lang-wrap').toggleClass('active');
  });

  // 필터 여닫기
  $('.main-search .filter-btn').on('click', function () {
    $('.main-search').toggleClass('active');
  });

  $('.main-search .apply-btn').on('click', function () {
    $('.main-search .search-wrap').removeClass('active');
  });

  $('.main-search .reset-btn').on('click', function () {
    // 체크박스 전체 해제
    $('.main-search .filter-wrap input[type="checkbox"]').prop(
      'checked',
      false,
    );
    // 날짜 초기화
    $('.main-search .filter-wrap input[type="date"]').val('');
    // has-value 클래스 제거
    $('.main-search .filter-wrap input[type="date"]').removeClass('has-value');
  });

  // 메인 슬라이더
  const mainSlider = new Swiper('.main-slider .swiper', {
    loop: true,
    speed: 800,
    autoplay: {
      delay: 3000,
      disableOnInteraction: false,
    },
    on: {
      init: function () {
        $('.swiper-button span').removeClass('active').eq(0).addClass('active');

        $('.progress-indicator-fill').css({
          left: '0%',
        });
      },
      slideChange: function () {
        const index = this.realIndex;

        $('.swiper-button span')
          .removeClass('active')
          .eq(index)
          .addClass('active');

        $('.progress-indicator-fill').css({
          left: `${index * 20}%`,
        });
      },
    },
  });

  $('.main-slider .swiper-button span').on('click', function () {
    const index = $(this).index();

    mainSlider.slideTo(index);
  });

  // 모바일 메뉴 열기
  $('#header .open-btn').on('click', function () {
    $('.m-menu-wrap').addClass('active');
    $('body').addClass('on');
  });

  // 모바일 메뉴 닫기
  $('.m-menu-wrap .close-btn').on('click', function () {
    $('.m-menu-wrap').removeClass('active');
    $('body').removeClass('on');
  });

  // 모바일 아코디언 메뉴
  $('#header .m-gnb > li > a').on('click', function (e) {
    e.preventDefault();
    $(this).parent().toggleClass('on').siblings().removeClass('on');
    $(this)
      .next()
      .stop()
      .slideToggle()
      .parent()
      .siblings()
      .find('.depth2')
      .stop()
      .slideUp();
  });

  const mainCollection = new Swiper('.main-collection .swiper', {
    // 모바일부터 큰화면으로 세팅
    slidesPerView: 1,
    spaceBetween: 30,
    breakpoints: {
      // 테블릿
      768: {
        slidesPerView: 'auto',
        spaceBetween: 82,
      },
      // pc
      1201: {
        slidesPerView: 'auto',
        spaceBetween: 82,
      },
    },
  });

  // 서브 lnb 슬라이더
  const subSlider = new Swiper('.sub-slider .swiper', {
    slidesPerView: 'auto',
    spaceBetween: 12,
    freeMode: true,
  });

  // 모바일 드롭다운 열기/닫기
  $('.info .select-btn').on('click', function () {
    $('.subway-menu').toggleClass('on');
  });

  $('.info .subway-list button').on('click', function () {
    // 클릭한 버튼의 부모 li에 active걸고 나머지 제거
    $(this).parent().toggleClass('active').siblings().removeClass('active');

    // 클릭한 버튼의 텍스트를 위쪽 버튼 텍스트에 넣기
    $('.info .select-btn span').text($(this).find('span').text());

    // 닫기
    $('.subway-menu').removeClass('on');

    // 클릭한 버튼의 아이콘으로 위쪽 버튼 아이콘 주소 변경
    let path = $(this).find('img').attr('src');
    $('.info .select-btn img').attr('src', path);

    let idx = $(this).parent().index();
    $('.map-image-wrap .map-image').eq(idx).show().siblings().hide();
  });
});
