from rest_framework.routers import SimpleRouter

from .views import QuestionPaperViewSet

router = SimpleRouter()
router.register("", QuestionPaperViewSet, basename="question-paper")
urlpatterns = router.urls
